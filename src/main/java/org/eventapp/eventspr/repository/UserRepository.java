package org.eventapp.eventspr.repository;

import org.eventapp.eventspr.model.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;
import java.util.UUID;

@Repository
public interface UserRepository extends JpaRepository<User, UUID> {
    @org.springframework.data.jpa.repository.Query("SELECT u FROM User u WHERE u.email = :email")
    Optional<User> findByEmail(@org.springframework.data.repository.query.Param("email") String email);
    Boolean existsByEmail(String email);
}
