package com.pollpulse.api.realtime.events;

import com.pollpulse.api.participant.dto.QuestionResultsView;

/** Published after a vote is recorded, carrying the freshly-computed aggregate. */
public record ResultsUpdatedEvent(String slug, QuestionResultsView results) {}
