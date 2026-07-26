package com.pollpulse.api.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jws;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import javax.crypto.SecretKey;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/** Issues and verifies HS256 JWTs for authenticated owners. */
@Service
public class JwtService {

    private final SecretKey key;
    private final long expirationMs;

    public JwtService(
            @Value("${pollpulse.jwt.secret}") String secret,
            @Value("${pollpulse.jwt.expiration-ms}") long expirationMs) {
        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.expirationMs = expirationMs;
    }

    public String generateToken(Long ownerId, String email) {
        Instant now = Instant.now();
        return Jwts.builder()
                .subject(String.valueOf(ownerId))
                .claim("email", email)
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plusMillis(expirationMs)))
                .signWith(key)
                .compact();
    }

    /** Returns the parsed principal, or null if the token is missing/invalid/expired. */
    public OwnerPrincipal parsePrincipal(String token) {
        try {
            Jws<Claims> jws = Jwts.parser().verifyWith(key).build().parseSignedClaims(token);
            Claims claims = jws.getPayload();
            Long ownerId = Long.valueOf(claims.getSubject());
            String email = claims.get("email", String.class);
            return OwnerPrincipal.fromToken(ownerId, email);
        } catch (JwtException | IllegalArgumentException ex) {
            return null;
        }
    }
}
