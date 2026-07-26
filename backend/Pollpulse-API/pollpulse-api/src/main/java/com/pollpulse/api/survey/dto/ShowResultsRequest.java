package com.pollpulse.api.survey.dto;

import jakarta.validation.constraints.NotNull;

/** Toggle whether a question's results are shown to participants. */
public record ShowResultsRequest(@NotNull Boolean showResults) {}
