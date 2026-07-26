package com.pollpulse.api.security;

import com.pollpulse.api.domain.Owner;
import java.util.Collection;
import java.util.List;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

/**
 * Authenticated owner identity placed in the SecurityContext.
 * When built from a JWT, passwordHash/displayName may be null (not needed post-auth).
 */
public class OwnerPrincipal implements UserDetails {

    private static final List<GrantedAuthority> AUTHORITIES =
            List.of(new SimpleGrantedAuthority("ROLE_OWNER"));

    private final Long id;
    private final String email;
    private final String displayName;
    private final String passwordHash;

    public OwnerPrincipal(Long id, String email, String displayName, String passwordHash) {
        this.id = id;
        this.email = email;
        this.displayName = displayName;
        this.passwordHash = passwordHash;
    }

    /** Full principal loaded from the database (used at login). */
    public static OwnerPrincipal fromEntity(Owner owner) {
        return new OwnerPrincipal(
                owner.getId(), owner.getEmail(), owner.getDisplayName(), owner.getPasswordHash());
    }

    /** Lightweight principal reconstructed from a verified JWT (no DB hit). */
    public static OwnerPrincipal fromToken(Long id, String email) {
        return new OwnerPrincipal(id, email, null, null);
    }

    public Long getId() {
        return id;
    }

    public String getDisplayName() {
        return displayName;
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return AUTHORITIES;
    }

    @Override
    public String getPassword() {
        return passwordHash;
    }

    @Override
    public String getUsername() {
        return email;
    }
}
