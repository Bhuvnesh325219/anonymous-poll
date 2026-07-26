package com.pollpulse.api.participant.dto;

import jakarta.validation.constraints.NotBlank;
import java.util.List;

/**
 * A participant's answer. The populated field depends on the question type:
 * optionIds (SINGLE = 1, MULTI >= 1), text (OPEN), or rating (RATING).
 * participantToken is a client-generated UUID used for one-vote-per-question dedup.
 */
public record VoteRequest(
        @NotBlank String participantToken, List<Long> optionIds, String text, Integer rating) {}
