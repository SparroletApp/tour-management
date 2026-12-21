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
        private List<String> images;
        private CustomerDto customer;
        private List<DayDto> days;
    }
    @Getter @Setter public static class CustomerDto {
        private Long id;
        private String fullName, email, phone, address;
        private String status;           // ENQUIRED (default), IN_PROGRESS, CONFIRMED
        private List<String> notes;
        private Long companyId;          // set by the server from the package
        private Long tourPackageId;      // optional
        private Long customPackageId;    // optional (set by the server when created with a package)
    }
    @Getter @Setter public static class StatusRequest {
        private String status;           // ENQUIRED, IN_PROGRESS, CONFIRMED
    }
    @Getter @Setter public static class NoteRequest {
        private String note;             // add one note
        private List<String> notes;      // and/or several at once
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
        private List<String> images;
    }
    @Getter @Setter public static class ActivityDto {
        private String activityName, description;
        private Integer sequenceNumber;
        private BigDecimal cost;
        private List<String> images;
    }
}