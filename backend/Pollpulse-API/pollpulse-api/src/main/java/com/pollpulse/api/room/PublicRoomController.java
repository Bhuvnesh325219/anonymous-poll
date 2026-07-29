package com.pollpulse.api.room;

import com.pollpulse.api.chat.ChatMessage;
import com.pollpulse.api.chat.ChatService;
import com.pollpulse.api.chat.dto.SendChatRequest;
import com.pollpulse.api.room.dto.RoomPublicView;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Public, unauthenticated room API: view a room + read/send chat. */
@RestController
@RequestMapping("/api/public/rooms/{slug}")
public class PublicRoomController {

    private final RoomService roomService;
    private final ChatService chatService;

    public PublicRoomController(RoomService roomService, ChatService chatService) {
        this.roomService = roomService;
        this.chatService = chatService;
    }

    @GetMapping
    public RoomPublicView view(@PathVariable String slug) {
        return roomService.getPublicView(slug);
    }

    @GetMapping("/chat")
    public List<ChatMessage> history(@PathVariable String slug) {
        return chatService.history(slug);
    }

    @PostMapping("/chat")
    public ChatMessage send(@PathVariable String slug, @Valid @RequestBody SendChatRequest request) {
        return chatService.send(slug, request);
    }
}
