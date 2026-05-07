package org.eventapp.eventspr.model;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.util.UUID;

@Entity
@Table(name = "service_equipment")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ServiceEquipment {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "service_id")
    @com.fasterxml.jackson.annotation.JsonBackReference("service-equipments")
    private VendorService service;

    @Column(nullable = false)
    private String name;

    private String description;

    private Integer quantity;

    @Column(name = "extra_cost")
    private BigDecimal extraCost;
}
