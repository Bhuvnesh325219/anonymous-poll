package com.pollpulse.api.owner.dto;

import com.pollpulse.api.domain.Owner;
import java.time.Instant;

/** Public view of an owner (never exposes the password hash). */
public record OwnerResponse(Long id, String email, String displayName, Instant createdAt) {

    public static OwnerResponse from(Owner owner) {
        return new OwnerResponse(
                owner.getId(), owner.getEmail(), owner.getDisplayName(), owner.getCreatedAt());
    }
}
