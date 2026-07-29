package com.pollpulse.api.room.dto;

import com.pollpulse.api.domain.ChatRoom;
import com.pollpulse.api.domain.RoomStatus;

/** What a participant sees when they open a room's share link. */
public record RoomPublicView(String slug, String name, RoomStatus status) {

    public static RoomPublicView from(ChatRoom room) {
        return new RoomPublicView(room.getShareSlug(), room.getName(), room.getStatus());
    }
}
