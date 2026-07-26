package com.pollpulse.api.participant.dto;

/** One word's frequency within an OPEN (word cloud) result. */
public record WordCount(String word, long count) {}
