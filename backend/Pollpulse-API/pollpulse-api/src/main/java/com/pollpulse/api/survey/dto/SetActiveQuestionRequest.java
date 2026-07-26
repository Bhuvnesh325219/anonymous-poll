package com.pollpulse.api.survey.dto;

/** Set the currently-active question (owner-driven flow). null clears it (lobby / between questions). */
public record SetActiveQuestionRequest(Long questionId) {}
