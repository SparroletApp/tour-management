package com.example.tourmanagement.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.math.BigDecimal;
import java.time.*;
import java.util.*;

@Entity
@Table(name = "custom_day_stays")
@Getter @Setter @NoArgsConstructor
public class CustomStay {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String cityName;
    private String hotelName;
    private String hotelCategory;
    private String roomType;
    private String mealPlan;
    private BigDecimal cost;
    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private List<String> images = new ArrayList<>();
}