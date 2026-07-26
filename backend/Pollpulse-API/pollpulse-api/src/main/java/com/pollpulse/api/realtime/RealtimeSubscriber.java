package com.pollpulse.api.realtime;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.data.redis.connection.Message;
import org.springframework.data.redis.connection.MessageListener;
import org.springframework.stereotype.Component;

/**
 * Receives realtime events from Redis (published by any instance) and forwards them to
 * this instance's local STOMP subscribers. This is the cross-instance fan-out bridge.
 */
@Component
public class RealtimeSubscriber implements MessageListener {

    private static final Logger log = LoggerFactory.getLogger(RealtimeSubscriber.class);

    private final ObjectMapper objectMapper = new ObjectMapper().findAndRegisterModules();
    private final SimpMessagingTemplate messagingTemplate;

    public RealtimeSubscriber(SimpMessagingTemplate messagingTemplate) {
        this.messagingTemplate = messagingTemplate;
    }

    @Override
    public void onMessage(Message message, byte[] pattern) {
        try {
            RealtimeMessage event =
                    objectMapper.readValue(message.getBody(), RealtimeMessage.class);
            messagingTemplate.convertAndSend("/topic/surveys/" + event.slug(), event);
        } catch (Exception e) {
            log.warn("Failed to forward realtime message: {}", e.getMessage());
        }
    }
}
