package com.pollpulse.api.participant.dto;

import com.pollpulse.api.domain.Option;

/** Public option view shown to participants (no internal fields). */
public record OptionView(Long id, String text, int position) {

    public static OptionView from(Option option) {
        return new OptionView(option.getId(), option.getText(), option.getPosition());
    }
}
