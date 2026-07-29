package com.pollpulse.api.realtime;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.context.event.EventListener;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;
import org.springframework.web.socket.messaging.SessionSubscribeEvent;

/**
 * Tracks how many clients are watching each topic (a survey or a chat room) by listening to
 * STOMP subscribe/disconnect events for {@code /topic/surveys/{slug}} and
 * {@code /topic/rooms/{slug}}. Counts live in Redis (shared across instances) and each change
 * is broadcast as a PRESENCE event back to that same topic.
 */
@Component
public class PresenceTracker {

    /** sessionId -> topic destination, so a disconnect knows which counter to decrement. */
    private final Map<String, String> sessionTopic = new ConcurrentHashMap<>();

    private final StringRedisTemplate redis;
    private final RealtimePublisher publisher;

    public PresenceTracker(StringRedisTemplate redis, RealtimePublisher publisher) {
        this.redis = redis;
        this.publisher = publisher;
    }

    @EventListener
    public void onSubscribe(SessionSubscribeEvent event) {
        StompHeaderAccessor accessor = StompHeaderAccessor.wrap(event.getMessage());
        String destination = accessor.getDestination();
        String sessionId = accessor.getSessionId();
        if (sessionId == null || !isTracked(destination)) {
            return;
        }
        // Ignore a repeat subscription from the same session to the same topic.
        if (destination.equals(sessionTopic.putIfAbsent(sessionId, destination))) {
            return;
        }
        Long count = redis.opsForValue().increment(key(destination));
        broadcast(destination, count);
    }

    @EventListener
    public void onDisconnect(SessionDisconnectEvent event) {
        String destination = sessionTopic.remove(event.getSessionId());
        if (destination == null) {
            return;
        }
        Long count = redis.opsForValue().decrement(key(destination));
        if (count == null || count < 0) {
            redis.opsForValue().set(key(destination), "0");
            count = 0L;
        }
        broadcast(destination, count);
    }

    private boolean isTracked(String destination) {
        if (destination == null) {
            return false;
        }
        String slug = null;
        if (destination.startsWith("/topic/surveys/")) {
            slug = destination.substring("/topic/surveys/".length());
        } else if (destination.startsWith("/topic/rooms/")) {
            slug = destination.substring("/topic/rooms/".length());
        }
        return slug != null && !slug.isEmpty() && !slug.contains("/");
    }

    private void broadcast(String destination, Long count) {
        publisher.publish(
                new RealtimeMessage(
                        "PRESENCE", destination, Map.of("count", count == null ? 0L : count)));
    }

    private String key(String destination) {
        return "presence:" + destination;
    }
}
