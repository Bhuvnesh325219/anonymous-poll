package com.pollpulse.api.realtime.events;

/** Published when the owner closes a survey. */
public record SurveyClosedEvent(String slug) {}
