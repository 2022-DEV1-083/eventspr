package org.eventapp.eventspr.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.eventapp.eventspr.model.Role;

import java.time.LocalDateTime;
import java.util.Set;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserDTO {
    private UUID id;
    private String email;
    private String fullName;
    private String phone;
    private String avatarUrl;
    private boolean verified;
    private boolean active;
    private LocalDateTime createdAt;
    private Set<Role> roles;
}
