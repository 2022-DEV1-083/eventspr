package org.eventapp.eventspr.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ContractDTO {
    private UUID bookingId;
    private String filePath;
}
