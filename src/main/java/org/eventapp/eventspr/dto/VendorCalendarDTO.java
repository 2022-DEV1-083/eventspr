package org.eventapp.eventspr.dto;

import lombok.*;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VendorCalendarDTO {
    private List<BookingDTO> bookings;
    private List<VendorAvailabilityDTO> availabilities;
}
