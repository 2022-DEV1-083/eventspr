package org.eventapp.eventspr.model;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.util.UUID;

@Entity
@Table(name = "service_options")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ServiceOption {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "service_id")
    @com.fasterxml.jackson.annotation.JsonBackReference("service-options")
    private VendorService service;

    @Column(nullable = false)
    private String name; // e.g. "Chanteur disponible", "Dessert supplémentaire", "Décoration spécifique"

    private String description;

    @Column(nullable = false)
    private BigDecimal price;

    @Column(name = "price_type")
    @Builder.Default
    private String priceType = "fixed"; // fixed, per_person, per_item

    @Builder.Default
    private boolean available = true;
}
