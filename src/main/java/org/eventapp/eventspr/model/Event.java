package org.eventapp.eventspr.model;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "events")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Event {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "client_id")
    private User client;

    @Column(name = "event_type", nullable = false)
    private String eventType;

    @Column(name = "event_date")
    private LocalDate eventDate;

    @Column(name = "guest_count")
    @Builder.Default
    private Integer guestCount = 50;

    private BigDecimal budget;
    private String location;
    private String description;

    @Column(length = 20)
    @Builder.Default
    private String status = "draft"; // draft, planning, confirmed, completed, cancelled

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @OneToMany(mappedBy = "event", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    @com.fasterxml.jackson.annotation.JsonManagedReference("event-packages")
    private List<PackageOffer> packages = new ArrayList<>();
}
