package com.pollpulse.api.participant;

/** Central definition of the Redis key layout for live poll state. */
public final class RedisKeys {

    private RedisKeys() {}

    /** Hash optionId -> count, for SINGLE/MULTI questions. */
    public static String counts(long surveyId, long questionId) {
        return "poll:%d:q:%d:counts".formatted(surveyId, questionId);
    }

    /** Hash with fields "sum" and "count", for RATING questions. */
    public static String rating(long surveyId, long questionId) {
        return "poll:%d:q:%d:rating".formatted(surveyId, questionId);
    }

    /** Hash word -> count, for OPEN (word cloud) questions. */
    public static String words(long surveyId, long questionId) {
        return "poll:%d:q:%d:words".formatted(surveyId, questionId);
    }

    /** Counter of distinct participants who answered a question. */
    public static String responders(long surveyId, long questionId) {
        return "poll:%d:q:%d:responders".formatted(surveyId, questionId);
    }

    /** Idempotency / dedup marker: one participant may answer a question once. */
    public static String dedup(long questionId, String participantToken) {
        return "vote:dedup:%d:%s".formatted(questionId, participantToken);
    }
}
