package com.pollpulse.api.survey.dto;

import com.pollpulse.api.domain.AuthMode;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Create a new survey (starts in DRAFT). authMode defaults to ANON when omitted. */
public record CreateSurveyRequest(
        @NotBlank @Size(max = 255) String title,
        @Size(max = 1000) String description,
        AuthMode authMode,
        Boolean resultsVisibleDefault) {}
