package org.eventapp.eventspr.model;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "vendor_availability", uniqueConstraints = {
    @UniqueConstraint(columnNames = {"vendor_id", "date"})
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VendorAvailability {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "vendor_id")
    @com.fasterxml.jackson.annotation.JsonBackReference("vendor-availabilities")
    private VendorProfile vendor;

    @Column(nullable = false)
    private LocalDate date;

    @Column(length = 20)
    @Builder.Default
    private String status = "available"; // available, booked, blocked

    @Column(length = 500)
    private String reason; // e.g., "Holiday", "Personal Event", etc.
}
