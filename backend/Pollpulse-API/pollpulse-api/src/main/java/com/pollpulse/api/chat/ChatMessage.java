package com.pollpulse.api.chat;

/** A single chat message broadcast to everyone in a survey's live room. */
public record ChatMessage(String id, String sender, String text, long sentAt) {}
