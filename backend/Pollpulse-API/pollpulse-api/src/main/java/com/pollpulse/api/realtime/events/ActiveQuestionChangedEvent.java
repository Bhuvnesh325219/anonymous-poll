package com.pollpulse.api.realtime.events;

import com.pollpulse.api.participant.dto.ActiveQuestionView;

/** Published when the owner changes (or clears) the active question. view is null when cleared. */
public record ActiveQuestionChangedEvent(String slug, ActiveQuestionView view) {}
