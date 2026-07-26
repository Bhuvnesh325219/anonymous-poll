package com.pollpulse.api.participant.dto;

/** One option's tally within a SINGLE/MULTI result. */
public record OptionCount(Long optionId, String text, long count, double percentage) {}
