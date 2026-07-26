package com.pollpulse.api.participant;

import com.pollpulse.api.domain.Question;
import com.pollpulse.api.participant.dto.OptionCount;
import com.pollpulse.api.participant.dto.QuestionResultsView;
import com.pollpulse.api.participant.dto.WordCount;
import com.pollpulse.api.repository.ResponseRepository;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;

/**
 * Builds a question's aggregate two ways: from the Redis counters (hot path for the live
 * participant stream) and from Postgres (durable source of truth, for owner/past results).
 */
@Component
public class ResultsAggregator {

    private static final int MAX_WORDS = 100;

    private final StringRedisTemplate redis;
    private final ResponseRepository responseRepository;

    public ResultsAggregator(StringRedisTemplate redis, ResponseRepository responseRepository) {
        this.redis = redis;
        this.responseRepository = responseRepository;
    }

    /** Durable aggregate computed from Postgres — survives Redis eviction/restart. */
    public QuestionResultsView aggregateFromDb(Question question) {
        long qid = question.getId();
        int responders = (int) responseRepository.countResponders(qid);
        return switch (question.getType()) {
            case SINGLE, MULTI -> {
                Map<Long, Long> counts = new HashMap<>();
                for (Object[] row : responseRepository.countByOption(qid)) {
                    counts.put(((Number) row[0]).longValue(), ((Number) row[1]).longValue());
                }
                List<OptionCount> options =
                        question.getOptions().stream()
                                .map(
                                        opt -> {
                                            long c = counts.getOrDefault(opt.getId(), 0L);
                                            double pct =
                                                    responders > 0 ? (c * 100.0 / responders) : 0.0;
                                            return new OptionCount(
                                                    opt.getId(), opt.getText(), c, round1(pct));
                                        })
                                .toList();
                yield QuestionResultsView.options(qid, question.getType(), responders, options);
            }
            case RATING -> {
                Object[] stats = responseRepository.ratingStats(qid).get(0);
                double avg = ((Number) stats[0]).doubleValue();
                long count = ((Number) stats[1]).longValue();
                yield QuestionResultsView.rating(qid, (int) count, count > 0 ? round2(avg) : null);
            }
            case OPEN -> {
                Map<String, Long> wordCounts = new HashMap<>();
                for (String text : responseRepository.textAnswers(qid)) {
                    for (String word : WordTokenizer.tokenize(text)) {
                        wordCounts.merge(word, 1L, Long::sum);
                    }
                }
                List<WordCount> words =
                        wordCounts.entrySet().stream()
                                .map(e -> new WordCount(e.getKey(), e.getValue()))
                                .sorted(Comparator.comparingLong(WordCount::count).reversed())
                                .limit(MAX_WORDS)
                                .toList();
                yield QuestionResultsView.words(qid, responders, words);
            }
        };
    }

    public QuestionResultsView aggregate(long surveyId, Question question) {
        long qid = question.getId();
        return switch (question.getType()) {
            case SINGLE, MULTI -> {
                int responders = readInt(RedisKeys.responders(surveyId, qid));
                Map<Object, Object> counts =
                        redis.opsForHash().entries(RedisKeys.counts(surveyId, qid));
                List<OptionCount> options =
                        question.getOptions().stream()
                                .map(
                                        opt -> {
                                            long c =
                                                    toLong(
                                                            counts.get(
                                                                    String.valueOf(opt.getId())));
                                            double pct =
                                                    responders > 0 ? (c * 100.0 / responders) : 0.0;
                                            return new OptionCount(
                                                    opt.getId(), opt.getText(), c, round1(pct));
                                        })
                                .toList();
                yield QuestionResultsView.options(qid, question.getType(), responders, options);
            }
            case RATING -> {
                Map<Object, Object> r = redis.opsForHash().entries(RedisKeys.rating(surveyId, qid));
                long sum = toLong(r.get("sum"));
                long count = toLong(r.get("count"));
                Double avg = count > 0 ? round2((double) sum / count) : null;
                yield QuestionResultsView.rating(qid, (int) count, avg);
            }
            case OPEN -> {
                int responders = readInt(RedisKeys.responders(surveyId, qid));
                Map<Object, Object> w = redis.opsForHash().entries(RedisKeys.words(surveyId, qid));
                List<WordCount> words =
                        w.entrySet().stream()
                                .map(e -> new WordCount((String) e.getKey(), toLong(e.getValue())))
                                .sorted(Comparator.comparingLong(WordCount::count).reversed())
                                .limit(MAX_WORDS)
                                .toList();
                yield QuestionResultsView.words(qid, responders, words);
            }
        };
    }

    private int readInt(String key) {
        String v = redis.opsForValue().get(key);
        return v == null ? 0 : Integer.parseInt(v);
    }

    private long toLong(Object v) {
        return v == null ? 0L : Long.parseLong(v.toString());
    }

    private double round1(double v) {
        return Math.round(v * 10.0) / 10.0;
    }

    private double round2(double v) {
        return Math.round(v * 100.0) / 100.0;
    }
}
