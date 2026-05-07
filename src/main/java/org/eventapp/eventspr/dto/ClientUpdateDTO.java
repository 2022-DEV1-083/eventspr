package org.eventapp.eventspr.dto;

import lombok.Data;

@Data
public class ClientUpdateDTO {
    private String fullName;
    private String phone;
    private String avatarUrl;
}
