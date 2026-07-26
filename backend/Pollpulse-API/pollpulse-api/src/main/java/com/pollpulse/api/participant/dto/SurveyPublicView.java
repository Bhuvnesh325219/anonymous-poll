package com.pollpulse.api.participant.dto;

import com.pollpulse.api.domain.SurveyStatus;

/** What a participant sees when they open a share link. Only the active question is exposed. */
public record SurveyPublicView(
        String slug,
        String title,
        String description,
        SurveyStatus status,
        boolean resultsVisibleDefault,
        ActiveQuestionView activeQuestion) {}
