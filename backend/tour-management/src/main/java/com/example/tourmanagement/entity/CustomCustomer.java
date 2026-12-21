
package com.example.tourmanagement.entity;

import jakarta.persistence.*;
import lombok.*;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "custom_customers")
@Getter
@Setter
@NoArgsConstructor
public class CustomCustomer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String fullName;
    private String email;
    private String phone;
    private String address;

    private String status;

    @ElementCollection
    @CollectionTable(
            name = "custom_customer_notes",
            joinColumns = @JoinColumn(name = "customer_id")
    )
    @Column(name = "note")
    private List<String> notes = new ArrayList<>();

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "company_id", nullable = false)
    private CompanyEntity company;

    @ManyToOne(fetch = FetchType.LAZY, optional = true)
    @JoinColumn(name = "tour_package_id", nullable = true)
    private TourPackage tourPackage;

    @OneToOne(fetch = FetchType.LAZY, optional = true)
    @JoinColumn(name = "custom_package_id", nullable = true)
    private CustomPackage customPackage;
}
