package org.eventapp.eventspr.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PackageOfferDTO {
    private UUID id;
    private String name;
    private String tier;
    private BigDecimal totalPrice;
    private BigDecimal discountPercent;
    private BigDecimal finalPrice;
    private String status;
    private UUID eventId;
    private String eventType;
}
