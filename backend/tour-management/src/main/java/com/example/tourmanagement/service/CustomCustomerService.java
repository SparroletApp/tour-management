package com.example.tourmanagement.service;

import com.example.tourmanagement.dto.customtour.CustomTourDtos.CustomerDto;
import com.example.tourmanagement.entity.CustomPackage;

import java.util.List;

public interface CustomCustomerService {

    /** Standalone create (companyId required; tourPackageId and customPackageId optional). */
    CustomerDto create(CustomerDto dto);

    /** Create or update the customer linked to the given (already saved) custom package. */
    CustomerDto saveForPackage(CustomerDto dto, CustomPackage pkg);

    CustomerDto getById(Long id);

    List<CustomerDto> getByCompanyId(Long companyId);

    List<CustomerDto> getByTourPackageId(Long tourPackageId);

    /** Throws 404 when the custom package has no customer. */
    CustomerDto getByCustomPackageId(Long customPackageId);

    /** Returns null when the custom package has no customer. */
    CustomerDto findByCustomPackageId(Long customPackageId);

    CustomerDto update(Long id, CustomerDto dto);

    /** Change only the status (ENQUIRED, IN_PROGRESS, CONFIRMED). */
    CustomerDto changeStatus(Long id, String status);

    /** Append notes to the customer's existing notes. */
    CustomerDto addNotes(Long id, List<String> notes);

    void delete(Long id);

    void deleteByCustomPackageId(Long customPackageId);
}