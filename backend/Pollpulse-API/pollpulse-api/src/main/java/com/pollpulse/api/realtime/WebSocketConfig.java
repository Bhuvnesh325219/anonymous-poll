package com.pollpulse.api.realtime;

import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

/**
 * STOMP over WebSocket, used purely for server->client push (votes arrive via REST).
 * Uses the in-memory simple broker per instance; cross-instance fan-out is handled by
 * the Redis Pub/Sub bridge ({@link RealtimeSubscriber}).
 */
@Configuration
@EnableWebSocketMessageBroker
public class WebSocketConfig implements WebSocketMessageBrokerConfigurer {

    private final List<String> allowedOrigins;

    public WebSocketConfig(@Value("${pollpulse.cors.allowed-origins}") List<String> allowedOrigins) {
        this.allowedOrigins = allowedOrigins;
    }

    @Override
    public void configureMessageBroker(MessageBrokerRegistry registry) {
        registry.enableSimpleBroker("/topic");
        registry.setApplicationDestinationPrefixes("/app");
    }

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        String[] origins = allowedOrigins.toArray(String[]::new);
        // Raw WebSocket endpoint.
        registry.addEndpoint("/ws").setAllowedOriginPatterns(origins);
        // SockJS fallback endpoint (for browsers/networks without native WS).
        registry.addEndpoint("/ws").setAllowedOriginPatterns(origins).withSockJS();
    }
}
