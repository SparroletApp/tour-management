package com.example.tourmanagement.service;

import com.example.tourmanagement.dto.customtour.CustomTourDtos.CustomerDto;
import com.example.tourmanagement.entity.CompanyEntity;
import com.example.tourmanagement.entity.CustomCustomer;
import com.example.tourmanagement.entity.CustomPackage;
import com.example.tourmanagement.entity.TourPackage;
import com.example.tourmanagement.repository.CompanyRepository;
import com.example.tourmanagement.repository.CustomCustomerRepository;
import com.example.tourmanagement.repository.CustomPackageRepository;
import com.example.tourmanagement.repository.TourPackageRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.Set;

@Service
@RequiredArgsConstructor
@Transactional
public class CustomCustomerServiceImpl implements CustomCustomerService {
    private final CustomCustomerRepository repo;
    private final TourPackageRepository tourRepo;
    private final CustomPackageRepository packageRepo;
    private final CompanyRepository companyRepo;

    private static final Set<String> STATUSES = Set.of("ENQUIRED", "IN_PROGRESS", "CONFIRMED");
    private static final String DEFAULT_STATUS = "ENQUIRED";

    @Override
    public CustomerDto create(CustomerDto dto) {
        validate(dto);
        if (dto.getCompanyId() == null) throw bad("companyId is required");
        CompanyEntity company = companyRepo.findById(dto.getCompanyId())
                .orElseThrow(() -> notFound("Company not found"));

        CustomCustomer c = new CustomCustomer();
        copyFields(dto, c);
        c.setCompany(company);
        c.setTourPackage(resolveTour(dto.getTourPackageId()));
        c.setCustomPackage(resolveCustomPackage(dto.getCustomPackageId(), company.getId(), null));
        return toDto(repo.save(c));
    }

    @Override
    public CustomerDto saveForPackage(CustomerDto dto, CustomPackage pkg) {
        validate(dto);
        CustomCustomer c = repo.findByCustomPackage_Id(pkg.getId()).orElseGet(CustomCustomer::new);
        copyFields(dto, c);
        c.setCustomPackage(pkg);
        c.setCompany(pkg.getCompany());
        // optional tour package: explicit value wins, otherwise fall back to the package's base tour
        Long tourId = dto.getTourPackageId() != null ? dto.getTourPackageId() : pkg.getBaseTourPackageId();
        c.setTourPackage(resolveTour(tourId));
        return toDto(repo.save(c));
    }

    @Override
    @Transactional(readOnly = true)
    public CustomerDto getById(Long id) {
        return toDto(find(id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<CustomerDto> getByCompanyId(Long companyId) {
        return repo.findByCompany_IdOrderByIdDesc(companyId).stream().map(this::toDto).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<CustomerDto> getByTourPackageId(Long tourPackageId) {
        return repo.findByTourPackage_Id(tourPackageId).stream().map(this::toDto).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public CustomerDto getByCustomPackageId(Long customPackageId) {
        return repo.findByCustomPackage_Id(customPackageId).map(this::toDto)
                .orElseThrow(() -> notFound("No customer for this custom package"));
    }

    @Override
    @Transactional(readOnly = true)
    public CustomerDto findByCustomPackageId(Long customPackageId) {
        if (customPackageId == null) return null;
        return repo.findByCustomPackage_Id(customPackageId).map(this::toDto).orElse(null);
    }

    @Override
    public CustomerDto update(Long id, CustomerDto dto) {
        validate(dto);
        CustomCustomer c = find(id);
        Long companyId = c.getCompany().getId();
        if (dto.getCompanyId() != null && !dto.getCompanyId().equals(companyId))
            throw bad("Customer cannot be moved to another company");

        copyFields(dto, c);
        c.setTourPackage(resolveTour(dto.getTourPackageId()));
        c.setCustomPackage(resolveCustomPackage(dto.getCustomPackageId(), companyId, c.getId()));
        return toDto(repo.save(c));
    }

    @Override
    public void delete(Long id) {
        repo.delete(find(id));
    }

    @Override
    public void deleteByCustomPackageId(Long customPackageId) {
        repo.deleteByCustomPackage_Id(customPackageId);
    }

    @Override
    public CustomerDto changeStatus(Long id, String status) {
        if (blank(status)) throw bad("status is required");
        CustomCustomer c = find(id);
        c.setStatus(normalizeStatus(status));
        return toDto(repo.save(c));
    }

    @Override
    public CustomerDto addNotes(Long id, List<String> notes) {
        List<String> clean = notes == null ? List.of()
                : notes.stream().filter(n -> !blank(n)).map(String::trim).toList();
        if (clean.isEmpty()) throw bad("At least one note is required");
        CustomCustomer c = find(id);
        c.getNotes().addAll(clean);
        return toDto(repo.save(c));
    }

    // ------------------------------------------------------------------

    private static String normalizeStatus(String status) {
        String s = status.trim().toUpperCase();
        if (!STATUSES.contains(s)) throw bad("Invalid status: " + status);
        return s;
    }

    private CustomCustomer find(Long id) {
        return repo.findById(id).orElseThrow(() -> notFound("Customer not found"));
    }

    private TourPackage resolveTour(Long tourId) {
        if (tourId == null) return null;
        return tourRepo.findById(tourId).orElseThrow(() -> notFound("Tour package not found"));
    }

    /** Custom package must exist, belong to the same company and not be linked to another customer. */
    private CustomPackage resolveCustomPackage(Long packageId, Long companyId, Long customerId) {
        if (packageId == null) return null;
        CustomPackage pkg = packageRepo.findById(packageId)
                .orElseThrow(() -> notFound("Custom package not found"));
        if (!pkg.getCompany().getId().equals(companyId))
            throw bad("Custom package belongs to a different company");
        repo.findByCustomPackage_Id(packageId).ifPresent(existing -> {
            if (!Objects.equals(existing.getId(), customerId))
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "Custom package already has a customer");
        });
        return pkg;
    }

    private static void validate(CustomerDto d) {
        if (d == null || blank(d.getFullName()) || blank(d.getPhone()))
            throw bad("Customer name and phone are required");
    }

    private static void copyFields(CustomerDto d, CustomCustomer c) {
        c.setFullName(d.getFullName());
        c.setEmail(d.getEmail());
        c.setPhone(d.getPhone());
        c.setAddress(d.getAddress());

        // status: validated, defaults to ENQUIRED for a new customer
        if (!blank(d.getStatus())) {
            c.setStatus(normalizeStatus(d.getStatus()));
        } else if (blank(c.getStatus())) {
            c.setStatus(DEFAULT_STATUS);
        }

        // notes: null = keep existing, list = replace
        if (d.getNotes() != null) {
            c.getNotes().clear();
            d.getNotes().stream()
                    .filter(n -> !blank(n))
                    .map(String::trim)
                    .forEach(c.getNotes()::add);
        }
    }

    private CustomerDto toDto(CustomCustomer c) {
        CustomerDto d = new CustomerDto();
        d.setId(c.getId());
        d.setFullName(c.getFullName());
        d.setEmail(c.getEmail());
        d.setPhone(c.getPhone());
        d.setAddress(c.getAddress());
        d.setStatus(c.getStatus());
        d.setNotes(new ArrayList<>(c.getNotes()));
        d.setCompanyId(c.getCompany() == null ? null : c.getCompany().getId());
        d.setTourPackageId(c.getTourPackage() == null ? null : c.getTourPackage().getId());
        d.setCustomPackageId(c.getCustomPackage() == null ? null : c.getCustomPackage().getId());
        return d;
    }

    private static boolean blank(String s) { return s == null || s.isBlank(); }

    private static ResponseStatusException bad(String m) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, m);
    }

    private static ResponseStatusException notFound(String m) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, m);
    }
}