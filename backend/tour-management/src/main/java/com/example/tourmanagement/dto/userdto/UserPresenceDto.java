package com.example.tourmanagement.dto.userdto;

import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

@Getter
@Setter
public class UserPresenceDto {

    private Long id;
    private String name;
    private String email;
    private String role;
    private PresentStatus status;
    private LocalDateTime lastSeen;
    private LocalDateTime lastActivity;
}