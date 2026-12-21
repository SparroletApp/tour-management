package com.example.tourmanagement.repository;

import com.example.tourmanagement.entity.CustomPackage;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface CustomPackageRepository extends JpaRepository<CustomPackage, Long> {
    List<CustomPackage> findByCompany_IdOrderByIdDesc(Long companyId);
    Optional<CustomPackage> findByPackageCode(String packageCode);
}