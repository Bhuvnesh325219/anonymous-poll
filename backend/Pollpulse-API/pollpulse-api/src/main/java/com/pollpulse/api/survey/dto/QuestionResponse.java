package com.pollpulse.api.survey.dto;

import com.pollpulse.api.domain.Question;
import com.pollpulse.api.domain.QuestionType;
import java.util.List;

public record QuestionResponse(
        Long id,
        QuestionType type,
        String text,
        int position,
        boolean showResults,
        Integer minRating,
        Integer maxRating,
        List<OptionResponse> options) {

    public static QuestionResponse from(Question q) {
        return new QuestionResponse(
                q.getId(),
                q.getType(),
                q.getText(),
                q.getPosition(),
                q.isShowResults(),
                q.getMinRating(),
                q.getMaxRating(),
                q.getOptions().stream().map(OptionResponse::from).toList());
    }
}
