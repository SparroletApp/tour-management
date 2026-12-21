package com.example.tourmanagement.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

@Entity
@Table(name = "custom_package_days")
@Getter @Setter @NoArgsConstructor
public class CustomDay {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Integer dayNumber;
    private LocalDate tourDate;
    private String title;
    @Column(length = 2000)
    private String description;

    @OneToMany(cascade = CascadeType.ALL, orphanRemoval = true)
    @JoinColumn(name = "day_id", nullable = false, updatable = false)
    @OrderBy("departureTime")
    private List<CustomTravel> travels = new ArrayList<>();
    @OneToMany(cascade = CascadeType.ALL, orphanRemoval = true)
    @JoinColumn(name = "day_id", nullable = false, updatable = false)
    @OrderBy("id")
    private List<CustomStay> stays = new ArrayList<>();
    @OneToMany(cascade = CascadeType.ALL, orphanRemoval = true)
    @JoinColumn(name = "day_id", nullable = false, updatable = false)
    @OrderBy("sequenceNumber")
    private List<CustomActivity> activities = new ArrayList<>();
}