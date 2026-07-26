package com.pollpulse.api.survey.dto;

import com.pollpulse.api.domain.AuthMode;
import com.pollpulse.api.domain.Survey;
import com.pollpulse.api.domain.SurveyStatus;
import java.time.Instant;

/** Lightweight survey view for list endpoints. */
public record SurveySummaryResponse(
        Long id,
        String title,
        SurveyStatus status,
        AuthMode authMode,
        String shareSlug,
        int questionCount,
        Instant createdAt,
        Instant updatedAt) {

    public static SurveySummaryResponse from(Survey s) {
        return new SurveySummaryResponse(
                s.getId(),
                s.getTitle(),
                s.getStatus(),
                s.getAuthMode(),
                s.getShareSlug(),
                s.getQuestions().size(),
                s.getCreatedAt(),
                s.getUpdatedAt());
    }
}
