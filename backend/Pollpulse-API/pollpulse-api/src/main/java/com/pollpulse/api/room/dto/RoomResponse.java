package com.pollpulse.api.room.dto;

import com.pollpulse.api.domain.ChatRoom;
import com.pollpulse.api.domain.RoomStatus;
import java.time.Instant;

public record RoomResponse(
        Long id,
        Long ownerId,
        String name,
        RoomStatus status,
        String shareSlug,
        Instant createdAt) {

    public static RoomResponse from(ChatRoom room) {
        return new RoomResponse(
                room.getId(),
                room.getOwner().getId(),
                room.getName(),
                room.getStatus(),
                room.getShareSlug(),
                room.getCreatedAt());
    }
}
