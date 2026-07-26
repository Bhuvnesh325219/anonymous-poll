package com.pollpulse.api.survey.dto;

import com.pollpulse.api.domain.QuestionType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

/**
 * Add a question to a survey. Type-specific rules (options for SINGLE/MULTI,
 * min/max for RATING) are validated in the service. Options are ordered by list index.
 */
public record CreateQuestionRequest(
        @NotNull QuestionType type,
        @NotBlank @Size(max = 1000) String text,
        Boolean showResults,
        Integer minRating,
        Integer maxRating,
        List<@NotBlank @Size(max = 500) String> options) {}
