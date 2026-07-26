package com.pollpulse.api.survey.dto;

import com.pollpulse.api.domain.Option;

public record OptionResponse(Long id, String text, int position) {

    public static OptionResponse from(Option option) {
        return new OptionResponse(option.getId(), option.getText(), option.getPosition());
    }
}
