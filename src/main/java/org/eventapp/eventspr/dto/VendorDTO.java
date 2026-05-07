package org.eventapp.eventspr.dto;

import lombok.*;
import java.math.BigDecimal;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VendorDTO {
    private UUID id;
    private UUID userId;
    private String businessName;
    private String category;
    private String description;
    private String location;
    private BigDecimal basePrice;
    private String priceRange;
    private BigDecimal rating;
    private Integer reviewCount;
    private boolean verified;
    private Integer workingHourStart;
    private Integer workingHourEnd;
    private List<ServiceDTO> services;
    private Set<String> badges;
    private BigDecimal responseRate;
    private BigDecimal completionRate;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ServiceDTO {
        private UUID id;
        private String name;
        private String description;
        private BigDecimal price;
        private String priceType;
        private boolean active;
    }
}
