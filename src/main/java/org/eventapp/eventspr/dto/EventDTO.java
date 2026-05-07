package org.eventapp.eventspr.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EventDTO {
    private UUID id;
    private String eventType;
    private LocalDate eventDate;
    private Integer guestCount;
    private BigDecimal budget;
    private String location;
    private String description;
    private String status;
    private LocalDateTime createdAt;
    private UserDTO client;
}
