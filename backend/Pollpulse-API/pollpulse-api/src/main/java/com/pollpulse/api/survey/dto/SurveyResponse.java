package com.pollpulse.api.survey.dto;

import com.pollpulse.api.domain.AuthMode;
import com.pollpulse.api.domain.Survey;
import com.pollpulse.api.domain.SurveyStatus;
import java.time.Instant;
import java.util.List;

/** Full survey detail including its ordered questions and their options. */
public record SurveyResponse(
        Long id,
        Long ownerId,
        String title,
        String description,
        SurveyStatus status,
        AuthMode authMode,
        String shareSlug,
        Long activeQuestionId,
        boolean resultsVisibleDefault,
        Instant createdAt,
        Instant updatedAt,
        List<QuestionResponse> questions) {

    public static SurveyResponse from(Survey s) {
        return new SurveyResponse(
                s.getId(),
                s.getOwner().getId(),
                s.getTitle(),
                s.getDescription(),
                s.getStatus(),
                s.getAuthMode(),
                s.getShareSlug(),
                s.getActiveQuestionId(),
                s.isResultsVisibleDefault(),
                s.getCreatedAt(),
                s.getUpdatedAt(),
                s.getQuestions().stream().map(QuestionResponse::from).toList());
    }
}
