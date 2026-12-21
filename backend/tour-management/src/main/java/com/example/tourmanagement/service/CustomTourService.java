package com.example.tourmanagement.service;

import com.example.tourmanagement.dto.customtour.CustomTourDtos.*;
import com.example.tourmanagement.entity.*;
import com.example.tourmanagement.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.BeanUtils;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.function.Function;
import java.util.function.Supplier;
import java.util.stream.Stream;

@Service
@RequiredArgsConstructor
@Transactional
public class CustomTourService {
    private final CustomPackageRepository repo;
    private final CompanyRepository companyRepo;
    private final TourPackageRepository tourRepo;
    private final TourItineraryDayRepository dayRepo;
    private final TourItineraryActivityRepository activityRepo;
    private final TourHotelRepository hotelRepo;
    private final TourFlightRepository flightRepo;
    private final GarageStorageService storage;
    private static final Set<String> STATUSES = Set.of("ENQUIRY", "QUOTED", "CONFIRMED", "CANCELLED");

    public PackageDto create(PackageDto req) {
        if (req.getCompanyId() == null) throw bad("companyId is required");
        CustomPackage p = new CustomPackage();
        p.setCompany(companyRepo.findById(req.getCompanyId())
                .orElseThrow(() -> notFound("Company not found")));
        p.setStatus("ENQUIRY");
        apply(req, p);
        p = repo.save(p);
        p.setPackageCode(String.format("CUS-%04d", p.getId()));
        return toDto(p, true);
    }

    @Transactional(readOnly = true)
    public PackageDto getByPackageCode(String packageCode) {

        if (packageCode == null || packageCode.isBlank()) {
            throw bad("Custom tour package code is required");
        }

        CustomPackage p = repo.findByPackageCode(
                packageCode.trim().toUpperCase()
        ).orElseThrow(() ->
                notFound("Custom tour package not found: " + packageCode)
        );

        // true means return complete itinerary details
        return toDto(p, true);
    }

    // Start from a group package, then edit it for this user
    public PackageDto createFromPackage(Long tourId, PackageDto req) {
        TourPackage base = tourRepo.findById(tourId)
                .orElseThrow(() -> notFound("Tour package not found"));
        req.setCompanyId(base.getCompany().getId());
        req.setBaseTourPackageId(tourId);
        if (req.getTitle() == null) req.setTitle(base.getTourName());
        if (req.getCurrency() == null) req.setCurrency(base.getCurrency());

        var hotels = hotelRepo.findByTourPackageIdOrderByCheckInDate(tourId);
        var flights = flightRepo.findByTourPackageIdOrderByDepartureDateTime(tourId);

        List<DayDto> days = new ArrayList<>();
        for (TourItineraryDay d : dayRepo.findByTourPackageIdOrderByDayNumber(tourId)) {
            DayDto day = copy(d, DayDto::new);
            day.setTourDate(req.getStartDate() == null || d.getDayNumber() == null
                    ? null : req.getStartDate().plusDays(d.getDayNumber() - 1L));

            day.setActivities(activityRepo.findByItineraryDayIdOrderBySequenceNumber(d.getId())
                    .stream().map(a -> copy(a, ActivityDto::new)).toList());

            day.setStays(hotels.stream()
                    .filter(h -> d.getOvernightCity() != null
                            && d.getOvernightCity().equalsIgnoreCase(h.getCityName()))
                    .limit(1)
                    .map(h -> {
                        StayDto s = copy(h, StayDto::new);
                        s.setMealPlan(d.getMealPlan());
                        return s;
                    }).toList());

            day.setTravels(flights.stream()
                    .filter(f -> d.getTourDate() != null && f.getDepartureDateTime() != null
                            && f.getDepartureDateTime().toLocalDate().equals(d.getTourDate()))
                    .map(f -> {
                        TravelDto t = new TravelDto();
                        t.setTravelMode("FLIGHT");
                        t.setFromLocation(f.getDepartureAirport());
                        t.setToLocation(f.getArrivalAirport());
                        t.setReferenceNumber(f.getFlightNumber());
                        if (day.getTourDate() != null) {
                            long shift = ChronoUnit.DAYS.between(d.getTourDate(), day.getTourDate());
                            t.setDepartureTime(f.getDepartureDateTime().plusDays(shift));
                            if (f.getArrivalDateTime() != null)
                                t.setArrivalTime(f.getArrivalDateTime().plusDays(shift));
                        }
                        return t;
                    }).toList());
            days.add(day);
        }
        req.setDays(days);
        return create(req);
    }

    public PackageDto update(Long id, PackageDto req) {
        CustomPackage p = find(id);
        apply(req, p);
        return toDto(p, true);
    }

    public PackageDto changeStatus(Long id, String status) {
        if (!STATUSES.contains(status)) throw bad("Invalid status");
        CustomPackage p = find(id);
        p.setStatus(status);
        return toDto(p, true);
    }

    @Transactional(readOnly = true)
    public PackageDto get(Long id) {
        return toDto(find(id), true);
    }

    @Transactional(readOnly = true)
    public List<PackageDto> byCompany(Long companyId) {
        return repo.findByCompany_IdOrderByIdDesc(companyId).stream()
                .map(p -> toDto(p, false)).toList();
    }

    public void delete(Long id) {
        CustomPackage p = find(id);
        Set<String> keys = collectKeys(p);          // NEW: images to remove from Garage
        repo.delete(p);
        deleteAfterCommit(keys);                    // NEW
    }

    private void apply(PackageDto req, CustomPackage p) {
        CustomerDto c = req.getCustomer();
        if (c == null || blank(c.getFullName()) || blank(c.getPhone()))
            throw bad("Customer name and phone are required");
        if (req.getStartDate() != null && req.getEndDate() != null
                && req.getEndDate().isBefore(req.getStartDate()))
            throw bad("endDate cannot be before startDate");

        Set<String> keysBefore = collectKeys(p);    // NEW: images currently stored

        BeanUtils.copyProperties(req, p, "id", "packageCode", "status", "totalPrice",
                "customer", "days", "images");      // "images" added
        if (req.getImages() != null) p.setImages(toKeys(req.getImages()));   // NEW

        if (p.getCustomer() == null) p.setCustomer(new CustomCustomer());
        BeanUtils.copyProperties(c, p.getCustomer());

        if (req.getDays() != null) {                // CHANGED: was "return" (null = keep existing itinerary)
            p.getDays().clear();
            int number = 0;
            for (DayDto dd : req.getDays()) {
                CustomDay day = new CustomDay();
                BeanUtils.copyProperties(dd, day, "travels", "stays", "activities");
                number++;
                if (day.getDayNumber() == null) day.setDayNumber(number);
                list(dd.getTravels()).forEach(x -> day.getTravels().add(copy(x, CustomTravel::new)));

                list(dd.getStays()).forEach(x -> {              // CHANGED
                    CustomStay s = copy(x, CustomStay::new);
                    s.setImages(toKeys(x.getImages()));         // NEW
                    day.getStays().add(s);
                });
                list(dd.getActivities()).forEach(x -> {         // CHANGED
                    CustomActivity a = copy(x, CustomActivity::new);
                    a.setImages(toKeys(x.getImages()));         // NEW
                    day.getActivities().add(a);
                });
                p.getDays().add(day);
            }
            p.setTotalPrice(p.getDays().stream()
                    .flatMap(d -> Stream.of(
                                    d.getTravels().stream().map(CustomTravel::getCost),
                                    d.getStays().stream().map(CustomStay::getCost),
                                    d.getActivities().stream().map(CustomActivity::getCost))
                            .flatMap(Function.identity()))
                    .filter(Objects::nonNull)
                    .reduce(BigDecimal.ZERO, BigDecimal::add));
        }

        // NEW: delete from Garage whatever is no longer referenced
        Set<String> removed = new HashSet<>(keysBefore);
        removed.removeAll(collectKeys(p));
        deleteAfterCommit(removed);
    }

    private PackageDto toDto(CustomPackage p, boolean full) {
        PackageDto dto = new PackageDto();
        BeanUtils.copyProperties(p, dto, "customer", "days", "images");   // "images" added
        dto.setImages(toUrls(p.getImages()));                              // NEW
        dto.setCompanyId(p.getCompany().getId());
        dto.setCustomer(copy(p.getCustomer(), CustomerDto::new));
        if (full) {
            dto.setDays(p.getDays().stream().map(d -> {
                DayDto dd = new DayDto();
                BeanUtils.copyProperties(d, dd, "travels", "stays", "activities");
                dd.setTravels(d.getTravels().stream().map(x -> copy(x, TravelDto::new)).toList());
                dd.setStays(d.getStays().stream().map(x -> {            // CHANGED
                    StayDto s = copy(x, StayDto::new);
                    s.setImages(toUrls(x.getImages()));                 // NEW
                    return s;
                }).toList());
                dd.setActivities(d.getActivities().stream().map(x -> { // CHANGED
                    ActivityDto a = copy(x, ActivityDto::new);
                    a.setImages(toUrls(x.getImages()));                 // NEW
                    return a;
                }).toList());
                return dd;
            }).toList());
        }
        return dto;
    }

    // ------------------------------------------------------------------
    // NEW: image helpers
    // ------------------------------------------------------------------

    /** Client URLs (or raw keys) -> object keys stored in DB. */
    private List<String> toKeys(List<String> in) {
        String prefix = urlPrefix();
        List<String> out = new ArrayList<>();
        for (String v : list(in)) {
            if (blank(v)) continue;
            String key = v.trim();
            if (key.startsWith(prefix)) key = key.substring(prefix.length());
            if (key.startsWith("http://") || key.startsWith("https://"))
                throw bad("Image URL does not belong to this storage: " + v);
            out.add(key);
        }
        return out;
    }

    /** DB keys -> public URLs for the client. */
    private List<String> toUrls(List<String> keys) {
        return list(keys).stream().map(storage::getPublicUrl).filter(Objects::nonNull).toList();
    }

    /** Public URL prefix, derived from the existing getPublicUrl (no change needed there). */
    private String urlPrefix() {
        String sample = storage.getPublicUrl("x");
        return sample.substring(0, sample.length() - 1);
    }

    /** All image keys of a package, its stays and its activities. */
    private Set<String> collectKeys(CustomPackage p) {
        Set<String> keys = new HashSet<>(list(p.getImages()));
        if (p.getDays() != null) {
            for (CustomDay d : p.getDays()) {
                d.getStays().forEach(s -> keys.addAll(list(s.getImages())));
                d.getActivities().forEach(a -> keys.addAll(list(a.getImages())));
            }
        }
        return keys;
    }

    /** Delete from Garage only after the DB transaction commits. */
    private void deleteAfterCommit(Set<String> keys) {
        if (keys.isEmpty()) return;
        Runnable task = () -> keys.forEach(k -> {
            try { storage.deleteImage(k); } catch (Exception ignored) { }
        });
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override public void afterCommit() { task.run(); }
            });
        } else {
            task.run();
        }
    }

    // ------------------------------------------------------------------

    private CustomPackage find(Long id) {
        return repo.findById(id).orElseThrow(() -> notFound("Custom package not found"));
    }

    private static <T> T copy(Object source, Supplier<T> target) {
        T t = target.get();
        BeanUtils.copyProperties(source, t, "id", "images");   // "images" added: handled explicitly
        return t;
    }

    private static <T> List<T> list(List<T> l) { return l == null ? List.of() : l; }
    private static boolean blank(String s) { return s == null || s.isBlank(); }
    private static ResponseStatusException bad(String m) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, m);
    }
    private static ResponseStatusException notFound(String m) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, m);
    }
}