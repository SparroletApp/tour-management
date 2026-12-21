package com.example.tourmanagement.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

@Entity
@Table(name = "custom_day_travels")
@Getter @Setter @NoArgsConstructor
public class CustomTravel {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String travelMode;
    private String fromLocation;
    private String toLocation;
    private String referenceNumber;
    private LocalDateTime departureTime;
    private LocalDateTime arrivalTime;
    private BigDecimal cost;
}