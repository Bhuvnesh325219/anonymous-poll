package com.pollpulse.api.chat;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.pollpulse.api.chat.dto.SendChatRequest;
import com.pollpulse.api.domain.ChatRoom;
import com.pollpulse.api.domain.RoomStatus;
import com.pollpulse.api.realtime.RealtimeMessage;
import com.pollpulse.api.realtime.RealtimePublisher;
import com.pollpulse.api.repository.ChatRoomRepository;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.UUID;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

/** Live chat for a standalone room: validate -> rate-limit -> store recent (Redis) -> broadcast. */
@Service
public class ChatService {

    private static final int HISTORY_LIMIT = 50;
    private static final Duration RATE_WINDOW = Duration.ofMillis(800);

    // Boot 4's HTTP layer uses Jackson 3, so there is no Jackson-2 ObjectMapper bean.
    private final ObjectMapper objectMapper = new ObjectMapper().findAndRegisterModules();
    private final ChatRoomRepository roomRepository;
    private final StringRedisTemplate redis;
    private final RealtimePublisher publisher;

    public ChatService(
            ChatRoomRepository roomRepository,
            StringRedisTemplate redis,
            RealtimePublisher publisher) {
        this.roomRepository = roomRepository;
        this.redis = redis;
        this.publisher = publisher;
    }

    public ChatMessage send(String slug, SendChatRequest req) {
        ChatRoom room = requireRoom(slug);
        if (room.getStatus() != RoomStatus.OPEN) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This room is closed");
        }
        // Simple per-participant rate limit: ~1 message every 800ms.
        Boolean allowed =
                redis.opsForValue()
                        .setIfAbsent(rateKey(slug, req.participantToken()), "1", RATE_WINDOW);
        if (Boolean.FALSE.equals(allowed)) {
            throw new ResponseStatusException(
                    HttpStatus.TOO_MANY_REQUESTS, "You're sending messages too fast");
        }

        ChatMessage message =
                new ChatMessage(
                        UUID.randomUUID().toString(),
                        req.sender().trim(),
                        req.text().trim(),
                        Instant.now().toEpochMilli());

        store(slug, message);
        publisher.publish(RealtimeMessage.room("CHAT_MESSAGE", slug, message));
        return message;
    }

    public List<ChatMessage> history(String slug) {
        requireRoom(slug);
        List<String> raw = redis.opsForList().range(historyKey(slug), 0, HISTORY_LIMIT - 1);
        if (raw == null || raw.isEmpty()) {
            return List.of();
        }
        List<ChatMessage> messages = new ArrayList<>(raw.size());
        for (String json : raw) {
            try {
                messages.add(objectMapper.readValue(json, ChatMessage.class));
            } catch (Exception ignored) {
                // skip a malformed entry
            }
        }
        Collections.reverse(messages); // stored newest-first, return oldest-first
        return messages;
    }

    private ChatRoom requireRoom(String slug) {
        return roomRepository
                .findByShareSlug(slug)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Room not found"));
    }

    private void store(String slug, ChatMessage message) {
        try {
            String key = historyKey(slug);
            redis.opsForList().leftPush(key, objectMapper.writeValueAsString(message));
            redis.opsForList().trim(key, 0, HISTORY_LIMIT - 1);
        } catch (Exception ignored) {
            // history is best-effort; the live broadcast still goes out
        }
    }

    private String historyKey(String slug) {
        return "chatroom:" + slug + ":messages";
    }

    private String rateKey(String slug, String token) {
        return "chatroom:rate:" + slug + ":" + token;
    }
}
