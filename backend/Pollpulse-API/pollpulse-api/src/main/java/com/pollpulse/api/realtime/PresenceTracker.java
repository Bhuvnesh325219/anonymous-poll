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
 * Tracks how many clients are watching each survey by listening to STOMP subscribe/disconnect
 * events for {@code /topic/surveys/{slug}}. The count lives in Redis (shared across instances)
 * and every change is broadcast as a PRESENCE event so owners/participants update live.
 */
@Component
public class PresenceTracker {

    private static final String TOPIC_PREFIX = "/topic/surveys/";

    /** sessionId -> slug, so a disconnect knows which survey to decrement (per instance). */
    private final Map<String, String> sessionSlug = new ConcurrentHashMap<>();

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
        if (destination == null || sessionId == null || !destination.startsWith(TOPIC_PREFIX)) {
            return;
        }
        String slug = destination.substring(TOPIC_PREFIX.length());
        if (slug.isEmpty() || slug.contains("/")) {
            return;
        }
        // Ignore a repeat subscription from the same session to the same survey.
        if (slug.equals(sessionSlug.putIfAbsent(sessionId, slug))) {
            return;
        }
        Long count = redis.opsForValue().increment(key(slug));
        broadcast(slug, count);
    }

    @EventListener
    public void onDisconnect(SessionDisconnectEvent event) {
        String slug = sessionSlug.remove(event.getSessionId());
        if (slug == null) {
            return;
        }
        Long count = redis.opsForValue().decrement(key(slug));
        if (count == null || count < 0) {
            redis.opsForValue().set(key(slug), "0");
            count = 0L;
        }
        broadcast(slug, count);
    }

    private void broadcast(String slug, Long count) {
        publisher.publish(
                new RealtimeMessage("PRESENCE", slug, Map.of("count", count == null ? 0L : count)));
    }

    private String key(String slug) {
        return "presence:" + slug;
    }
}
