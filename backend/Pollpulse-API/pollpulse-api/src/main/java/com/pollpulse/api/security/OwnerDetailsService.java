package com.pollpulse.api.security;

import com.pollpulse.api.repository.OwnerRepository;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;

/** Loads an owner by email for authentication. Backs the DaoAuthenticationProvider. */
@Service
public class OwnerDetailsService implements UserDetailsService {

    private final OwnerRepository ownerRepository;

    public OwnerDetailsService(OwnerRepository ownerRepository) {
        this.ownerRepository = ownerRepository;
    }

    @Override
    public UserDetails loadUserByUsername(String email) {
        return ownerRepository
                .findByEmail(email)
                .map(OwnerPrincipal::fromEntity)
                .orElseThrow(() -> new UsernameNotFoundException("No owner with email " + email));
    }
}
