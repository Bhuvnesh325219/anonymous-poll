package com.pollpulse.api.participant.dto;

/** Vote acknowledgement. results is included only when the question shows results. */
public record VoteAck(String status, QuestionResultsView results) {}
