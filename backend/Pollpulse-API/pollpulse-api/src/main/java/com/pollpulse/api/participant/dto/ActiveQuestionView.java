package com.pollpulse.api.participant.dto;

import com.pollpulse.api.domain.Question;
import com.pollpulse.api.domain.QuestionType;
import java.util.List;

/** The single question a participant is currently allowed to answer. */
public record ActiveQuestionView(
        Long id,
        QuestionType type,
        String text,
        boolean showResults,
        Integer minRating,
        Integer maxRating,
        List<OptionView> options) {

    public static ActiveQuestionView from(Question q) {
        return new ActiveQuestionView(
                q.getId(),
                q.getType(),
                q.getText(),
                q.isShowResults(),
                q.getMinRating(),
                q.getMaxRating(),
                q.getOptions().stream().map(OptionView::from).toList());
    }
}
