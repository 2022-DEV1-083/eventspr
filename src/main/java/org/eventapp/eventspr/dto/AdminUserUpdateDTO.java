package org.eventapp.eventspr.dto;

import lombok.Data;
import org.eventapp.eventspr.model.Role;

import java.util.Set;

@Data
public class AdminUserUpdateDTO {
    private String fullName;
    private String phone;
    private Set<Role> roles;
    private Boolean active;
    private Boolean verified;
}
