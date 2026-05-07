package org.eventapp.eventspr.model;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@Entity
@Table(name = "vendor_profiles")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class VendorProfile {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @OneToOne
    @JoinColumn(name = "user_id", unique = true)
    @com.fasterxml.jackson.annotation.JsonIgnore
    private User user;

    @Column(name = "business_name", nullable = false)
    private String businessName;

    @Column(nullable = false)
    private String category;

    private String description;
    private String location;

    // Contact & address
    private String address;
    private String contactEmail;
    private String contactPhone;

    @Column(name = "base_price")
    private BigDecimal basePrice;

    @Column(name = "price_range")
    private String priceRange;

    @Builder.Default
    private BigDecimal rating = BigDecimal.ZERO;

    @Column(name = "review_count")
    @Builder.Default
    private Integer reviewCount = 0;

    @Builder.Default
    @Column(name = "is_verified")
    private boolean verified = false;

    @Column(name = "commission_rate")
    @Builder.Default
    private BigDecimal commissionRate = new BigDecimal("10.00");

    @Column(name = "working_hour_start")
    @Builder.Default
    private Integer workingHourStart = 9; // 9 AM default

    @Column(name = "working_hour_end")
    @Builder.Default
    private Integer workingHourEnd = 23; // 11 PM default

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @OneToMany(mappedBy = "vendor", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    @com.fasterxml.jackson.annotation.JsonManagedReference("vendor-services")
    private List<VendorService> services = new ArrayList<>();

    @OneToMany(mappedBy = "vendor", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    @com.fasterxml.jackson.annotation.JsonManagedReference("vendor-availabilities")
    private List<VendorAvailability> availabilities = new ArrayList<>();

    // Portfolio media (images/videos URLs)
    @ElementCollection
    @CollectionTable(name = "vendor_portfolio_images", joinColumns = @JoinColumn(name = "vendor_id"))
    @Column(name = "image_url")
    @Builder.Default
    private List<String> portfolioImages = new ArrayList<>();

    @ElementCollection
    @CollectionTable(name = "vendor_portfolio_videos", joinColumns = @JoinColumn(name = "vendor_id"))
    @Column(name = "video_url")
    @Builder.Default
    private List<String> portfolioVideos = new ArrayList<>();

    @ElementCollection
    @CollectionTable(name = "vendor_badges", joinColumns = @JoinColumn(name = "vendor_id"))
    @Column(name = "badge")
    @Builder.Default
    private Set<String> badges = new java.util.HashSet<>();

    @Column(name = "response_rate")
    @Builder.Default
    private BigDecimal responseRate = BigDecimal.ZERO;

    @Column(name = "completion_rate")
    @Builder.Default
    private BigDecimal completionRate = BigDecimal.ZERO;
}
