package com.pollpulse.api.owner;

import com.pollpulse.api.common.EmailAlreadyExistsException;
import com.pollpulse.api.domain.Owner;
import com.pollpulse.api.repository.OwnerRepository;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** Owner management: creation (shared by self-register and add-owner), lookup, listing. */
@Service
public class OwnerService {

    private final OwnerRepository ownerRepository;
    private final PasswordEncoder passwordEncoder;

    public OwnerService(OwnerRepository ownerRepository, PasswordEncoder passwordEncoder) {
        this.ownerRepository = ownerRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public Owner createOwner(String email, String rawPassword, String displayName) {
        String normalizedEmail = email.trim().toLowerCase();
        if (ownerRepository.existsByEmail(normalizedEmail)) {
            throw new EmailAlreadyExistsException(normalizedEmail);
        }
        Owner owner = new Owner();
        owner.setEmail(normalizedEmail);
        owner.setPasswordHash(passwordEncoder.encode(rawPassword));
        owner.setDisplayName(displayName == null || displayName.isBlank() ? null : displayName.trim());
        return ownerRepository.save(owner);
    }

    @Transactional(readOnly = true)
    public List<Owner> findAll() {
        return ownerRepository.findAll();
    }

    @Transactional(readOnly = true)
    public Owner getById(Long id) {
        return ownerRepository
                .findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Owner not found"));
    }
}
