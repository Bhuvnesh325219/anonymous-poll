package com.pollpulse.api.realtime;

/**
 * Envelope broadcast to a STOMP topic. {@code topic} is the full destination
 * (e.g. {@code /topic/surveys/{slug}} or {@code /topic/rooms/{slug}}).
 */
public record RealtimeMessage(String type, String topic, Object payload) {

    public static RealtimeMessage survey(String type, String slug, Object payload) {
        return new RealtimeMessage(type, "/topic/surveys/" + slug, payload);
    }

    public static RealtimeMessage room(String type, String slug, Object payload) {
        return new RealtimeMessage(type, "/topic/rooms/" + slug, payload);
    }
}
