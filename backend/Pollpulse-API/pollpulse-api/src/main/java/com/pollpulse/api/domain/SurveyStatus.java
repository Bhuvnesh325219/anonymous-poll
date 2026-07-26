package com.pollpulse.api.domain;

/** Lifecycle state machine for a survey: DRAFT -> LIVE -> CLOSED. */
public enum SurveyStatus {
    DRAFT,
    LIVE,
    CLOSED
}
