package com.pollpulse.api.realtime;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;

/** Publishes a realtime event to Redis so every API instance can forward it to its WS clients. */
@Component
public class RealtimePublisher {

    // Local mapper: Boot 4's HTTP layer uses Jackson 3, so there is no Jackson-2 ObjectMapper bean.
    private final ObjectMapper objectMapper = new ObjectMapper().findAndRegisterModules();
    private final StringRedisTemplate redisTemplate;

    public RealtimePublisher(StringRedisTemplate redisTemplate) {
        this.redisTemplate = redisTemplate;
    }

    public void publish(RealtimeMessage message) {
        try {
            String json = objectMapper.writeValueAsString(message);
            redisTemplate.convertAndSend(RedisPubSubConfig.EVENTS_CHANNEL, json);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Failed to serialize realtime message", e);
        }
    }
}
