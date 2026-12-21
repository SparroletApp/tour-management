package com.example.tourmanagement.repository;

import com.example.tourmanagement.entity.CustomCustomer;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CustomCustomerRepository extends JpaRepository<CustomCustomer, Long> {
    Optional<CustomCustomer> findByCustomPackage_Id(Long customPackageId);
    List<CustomCustomer> findByTourPackage_Id(Long tourPackageId);
    List<CustomCustomer> findByCompany_IdOrderByIdDesc(Long companyId);
    void deleteByCustomPackage_Id(Long customPackageId);
}