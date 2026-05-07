package org.eventapp.eventspr.dto;

import lombok.Data;

import java.util.UUID;

@Data
public class PaymentMethodDTO {
    private UUID id;
    private String type;      // card, bank_transfer, cash, paypal
    private String label;     // e.g., "Visa **** 4242"
    private String detailsMasked;
    private boolean isDefault;
}
