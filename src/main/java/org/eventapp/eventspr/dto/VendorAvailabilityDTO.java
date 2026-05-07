package org.eventapp.eventspr.dto;

import lombok.*;
import java.time.LocalDate;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VendorAvailabilityDTO {
    private UUID id;
    private LocalDate date;
    private String status;
}
