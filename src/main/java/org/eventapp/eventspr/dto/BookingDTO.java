package org.eventapp.eventspr.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BookingDTO {
    private UUID id;
    private UUID eventId;
    private String eventName;
    private UUID packageId;
    private String packageName;
    private UUID clientId;
    private String clientName;
    private UUID vendorId;
    private String vendorBusinessName;
    private LocalDate bookingDate;
    private BigDecimal totalAmount;
    private BigDecimal paidAmount;
    private BigDecimal discountPercent;
    private BigDecimal discountAmount;
    private BigDecimal remainingAmount;
    private String status;
    private EventDTO event;
}
