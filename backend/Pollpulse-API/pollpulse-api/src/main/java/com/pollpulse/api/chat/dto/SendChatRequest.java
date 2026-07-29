package com.pollpulse.api.chat.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SendChatRequest(
        @NotBlank @Size(max = 128) String participantToken,
        @NotBlank @Size(max = 40) String sender,
        @NotBlank @Size(max = 500) String text) {}
