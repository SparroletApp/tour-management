package com.example.tourmanagement.dto.customtour;

import lombok.*;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;

public class CustomTourDtos {
    @Getter @Setter public static class PackageDto {
        private Long id, companyId, baseTourPackageId;
        private String packageCode, title, currency, status, specialRequests;
        private LocalDate startDate, endDate;
        private Integer adults, children;
        private BigDecimal totalPrice;
        private List<String> images;              // NEW
        private CustomerDto customer;
        private List<DayDto> days;
    }
    @Getter @Setter public static class CustomerDto {
        private String fullName, email, phone, address;
    }
    @Getter @Setter public static class DayDto {
        private Integer dayNumber;
        private LocalDate tourDate;
        private String title, description;
        private List<TravelDto> travels;
        private List<StayDto> stays;
        private List<ActivityDto> activities;
    }
    @Getter @Setter public static class TravelDto {
        private String travelMode, fromLocation, toLocation, referenceNumber;
        private LocalDateTime departureTime, arrivalTime;
        private BigDecimal cost;
    }
    @Getter @Setter public static class StayDto {
        private String cityName, hotelName, hotelCategory, roomType, mealPlan;
        private BigDecimal cost;
        private List<String> images;              // NEW
    }
    @Getter @Setter public static class ActivityDto {
        private String activityName, description;
        private Integer sequenceNumber;
        private BigDecimal cost;
        private List<String> images;              // NEW
    }
}