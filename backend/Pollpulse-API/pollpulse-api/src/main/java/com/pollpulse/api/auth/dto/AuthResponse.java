package com.pollpulse.api.auth.dto;

/** Returned on successful register/login. */
public record AuthResponse(
        String token, String tokenType, Long ownerId, String email, String displayName) {

    public static AuthResponse bearer(String token, Long ownerId, String email, String displayName) {
        return new AuthResponse(token, "Bearer", ownerId, email, displayName);
    }
}
