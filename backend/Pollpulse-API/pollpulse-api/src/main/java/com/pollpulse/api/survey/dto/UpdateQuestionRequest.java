package com.pollpulse.api.survey.dto;

import com.pollpulse.api.domain.QuestionType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

/** Replace a question's content (DRAFT only). Options are fully replaced. */
public record UpdateQuestionRequest(
        @NotNull QuestionType type,
        @NotBlank @Size(max = 1000) String text,
        Boolean showResults,
        Integer minRating,
        Integer maxRating,
        List<@NotBlank @Size(max = 500) String> options) {}
