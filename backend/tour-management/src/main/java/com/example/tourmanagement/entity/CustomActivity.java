package com.example.tourmanagement.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.math.BigDecimal;
import java.time.*;
import java.util.*;

@Entity
@Table(name = "custom_day_activities")
@Getter @Setter @NoArgsConstructor
public class CustomActivity {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String activityName;
    @Column(length = 2000)
    private String description;
    private Integer sequenceNumber;
    private BigDecimal cost;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private List<String> images = new ArrayList<>();
}