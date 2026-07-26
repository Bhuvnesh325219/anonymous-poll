package com.pollpulse.api.domain;

/** The four supported question types. */
public enum QuestionType {
    OPEN,    // free text -> word cloud
    SINGLE,  // single-selection -> bar chart
    MULTI,   // multiple-selection -> bar chart
    RATING   // rating -> average
}
