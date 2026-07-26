package com.pollpulse.api.auth;

import com.pollpulse.api.auth.dto.AuthResponse;
import com.pollpulse.api.auth.dto.LoginRequest;
import com.pollpulse.api.auth.dto.RegisterRequest;
import com.pollpulse.api.domain.Owner;
import com.pollpulse.api.owner.OwnerService;
import com.pollpulse.api.security.JwtService;
import com.pollpulse.api.security.OwnerPrincipal;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;

/** Registration and login: creates owners and mints JWTs. */
@Service
public class AuthService {

    private final OwnerService ownerService;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;

    public AuthService(
            OwnerService ownerService,
            AuthenticationManager authenticationManager,
            JwtService jwtService) {
        this.ownerService = ownerService;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
    }

    public AuthResponse register(RegisterRequest request) {
        Owner owner =
                ownerService.createOwner(
                        request.email(), request.password(), request.displayName());
        String token = jwtService.generateToken(owner.getId(), owner.getEmail());
        return AuthResponse.bearer(
                token, owner.getId(), owner.getEmail(), owner.getDisplayName());
    }

    public AuthResponse login(LoginRequest request) {
        // Throws BadCredentialsException on failure -> mapped to 401 by the handler.
        Authentication authentication =
                authenticationManager.authenticate(
                        new UsernamePasswordAuthenticationToken(
                                request.email().trim().toLowerCase(), request.password()));
        OwnerPrincipal principal = (OwnerPrincipal) authentication.getPrincipal();
        String token = jwtService.generateToken(principal.getId(), principal.getUsername());
        return AuthResponse.bearer(
                token, principal.getId(), principal.getUsername(), principal.getDisplayName());
    }
}
