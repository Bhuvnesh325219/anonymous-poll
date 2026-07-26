package com.pollpulse.api.realtime;

/**
 * Envelope broadcast to participants over {@code /topic/surveys/{slug}}.
 * type is one of: QUESTION_CHANGED, RESULTS_UPDATE, SURVEY_CLOSED.
 */
public record RealtimeMessage(String type, String slug, Object payload) {}
