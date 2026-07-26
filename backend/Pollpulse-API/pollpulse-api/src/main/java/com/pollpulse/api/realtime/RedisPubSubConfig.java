package com.pollpulse.api.realtime;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.redis.connection.RedisConnectionFactory;
import org.springframework.data.redis.listener.ChannelTopic;
import org.springframework.data.redis.listener.RedisMessageListenerContainer;

/** Wires the Redis Pub/Sub channel that fans realtime events out across API instances. */
@Configuration
public class RedisPubSubConfig {

    /** Single channel carrying all realtime events; the payload names the survey slug. */
    public static final String EVENTS_CHANNEL = "pollpulse:events";

    @Bean
    public ChannelTopic eventsTopic() {
        return new ChannelTopic(EVENTS_CHANNEL);
    }

    @Bean
    public RedisMessageListenerContainer redisMessageListenerContainer(
            RedisConnectionFactory connectionFactory,
            RealtimeSubscriber subscriber,
            ChannelTopic eventsTopic) {
        RedisMessageListenerContainer container = new RedisMessageListenerContainer();
        container.setConnectionFactory(connectionFactory);
        container.addMessageListener(subscriber, eventsTopic);
        return container;
    }
}
