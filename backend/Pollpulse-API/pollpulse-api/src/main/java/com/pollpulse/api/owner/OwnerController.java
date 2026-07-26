package com.pollpulse.api.owner;

import com.pollpulse.api.domain.Owner;
import com.pollpulse.api.owner.dto.AddOwnerRequest;
import com.pollpulse.api.owner.dto.OwnerResponse;
import com.pollpulse.api.security.OwnerPrincipal;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Owner administration. All endpoints require an authenticated owner. */
@RestController
@RequestMapping("/api/owners")
public class OwnerController {

    private final OwnerService ownerService;

    public OwnerController(OwnerService ownerService) {
        this.ownerService = ownerService;
    }

    /** An existing owner adds another owner to the application. */
    @PostMapping
    public ResponseEntity<OwnerResponse> addOwner(@Valid @RequestBody AddOwnerRequest request) {
        Owner created =
                ownerService.createOwner(
                        request.email(), request.password(), request.displayName());
        return ResponseEntity.status(HttpStatus.CREATED).body(OwnerResponse.from(created));
    }

    /** The currently authenticated owner. */
    @GetMapping("/me")
    public OwnerResponse me(@AuthenticationPrincipal OwnerPrincipal principal) {
        return OwnerResponse.from(ownerService.getById(principal.getId()));
    }

    /** All owners (every owner can see all owners in this application). */
    @GetMapping
    public List<OwnerResponse> list() {
        return ownerService.findAll().stream().map(OwnerResponse::from).toList();
    }
}
