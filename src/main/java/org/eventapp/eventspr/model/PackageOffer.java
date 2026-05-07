package org.eventapp.eventspr.model;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;

@Entity
@Table(name = "packages")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PackageOffer {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "event_id")
    @com.fasterxml.jackson.annotation.JsonBackReference("event-packages")
    private Event event;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false, length = 20)
    private String tier; // essential, premium, luxury

    @Column(name = "total_price")
    private BigDecimal totalPrice;

    @Builder.Default
    private BigDecimal discountPercent = BigDecimal.ZERO;

    @Column(name = "final_price")
    private BigDecimal finalPrice;

    @Column(length = 20)
    @Builder.Default
    private String status = "proposed"; // proposed, selected, confirmed

    @OneToMany(mappedBy = "packageOffer", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    @com.fasterxml.jackson.annotation.JsonManagedReference("package-items")
    private Set<PackageServiceItem> items = new HashSet<>();
}
