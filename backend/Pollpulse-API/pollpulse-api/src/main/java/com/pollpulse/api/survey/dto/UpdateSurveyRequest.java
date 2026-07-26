package com.pollpulse.api.survey.dto;

import com.pollpulse.api.domain.AuthMode;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Update survey metadata. Allowed while DRAFT or LIVE, not once CLOSED. */
public record UpdateSurveyRequest(
        @NotBlank @Size(max = 255) String title,
        @Size(max = 1000) String description,
        AuthMode authMode,
        Boolean resultsVisibleDefault) {}
