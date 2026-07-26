package com.pollpulse.api.participant.dto;

import com.pollpulse.api.domain.QuestionType;
import java.util.List;

/**
 * Aggregated results for a question. Only the fields relevant to {@code type}
 * are populated: {@code options} for SINGLE/MULTI, {@code average}/{@code ratingCount}
 * for RATING, {@code words} for OPEN.
 */
public record QuestionResultsView(
        Long questionId,
        QuestionType type,
        int totalResponders,
        List<OptionCount> options,
        Double average,
        Integer ratingCount,
        List<WordCount> words) {

    public static QuestionResultsView options(Long questionId, QuestionType type, int responders, List<OptionCount> options) {
        return new QuestionResultsView(questionId, type, responders, options, null, null, null);
    }

    public static QuestionResultsView rating(Long questionId, int responders, Double average) {
        return new QuestionResultsView(questionId, QuestionType.RATING, responders, null, average, responders, null);
    }

    public static QuestionResultsView words(Long questionId, int responders, List<WordCount> words) {
        return new QuestionResultsView(questionId, QuestionType.OPEN, responders, null, null, null, words);
    }
}
