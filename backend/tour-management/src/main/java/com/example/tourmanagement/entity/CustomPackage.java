package com.example.tourmanagement.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.math.BigDecimal;
import java.time.*;
import java.util.*;

@Entity
@Table(name = "custom_packages")
@Getter @Setter @NoArgsConstructor
public class CustomPackage {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String packageCode;
    private String title;
    private Long baseTourPackageId;
    private LocalDate startDate;
    private LocalDate endDate;
    private Integer adults;
    private Integer children;
    private String currency;
    private String status;
    private BigDecimal totalPrice;
    @Column(length = 2000)
    private String specialRequests;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "company_id", nullable = false)
    private CompanyEntity company;
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private List<String> images = new ArrayList<>();
    @OneToOne(fetch = FetchType.LAZY, cascade = CascadeType.ALL, orphanRemoval = true, optional = false)
    @JoinColumn(name = "customer_id", nullable = false)
    private CustomCustomer customer;

    @OneToMany(cascade = CascadeType.ALL, orphanRemoval = true)
    @JoinColumn(name = "custom_package_id", nullable = false, updatable = false)
    @OrderBy("dayNumber")
    private List<CustomDay> days = new ArrayList<>();
    @org.hibernate.annotations.CreationTimestamp
    private LocalDateTime createdAt;
}