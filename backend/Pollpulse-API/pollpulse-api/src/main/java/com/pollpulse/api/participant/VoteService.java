package com.pollpulse.api.participant;

import com.pollpulse.api.domain.Option;
import com.pollpulse.api.domain.Question;
import com.pollpulse.api.domain.Response;
import com.pollpulse.api.domain.Survey;
import com.pollpulse.api.domain.SurveyStatus;
import com.pollpulse.api.participant.dto.QuestionResultsView;
import com.pollpulse.api.participant.dto.VoteAck;
import com.pollpulse.api.participant.dto.VoteRequest;
import com.pollpulse.api.realtime.events.ResultsUpdatedEvent;
import com.pollpulse.api.repository.QuestionRepository;
import com.pollpulse.api.repository.ResponseRepository;
import com.pollpulse.api.repository.SurveyRepository;
import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** Records anonymous votes: validate -> dedup -> persist -> Redis counters -> broadcast. */
@Service
public class VoteService {

    private static final Duration DEDUP_TTL = Duration.ofHours(24);

    private final SurveyRepository surveyRepository;
    private final QuestionRepository questionRepository;
    private final ResponseRepository responseRepository;
    private final StringRedisTemplate redis;
    private final ResultsAggregator aggregator;
    private final ApplicationEventPublisher eventPublisher;

    public VoteService(
            SurveyRepository surveyRepository,
            QuestionRepository questionRepository,
            ResponseRepository responseRepository,
            StringRedisTemplate redis,
            ResultsAggregator aggregator,
            ApplicationEventPublisher eventPublisher) {
        this.surveyRepository = surveyRepository;
        this.questionRepository = questionRepository;
        this.responseRepository = responseRepository;
        this.redis = redis;
        this.aggregator = aggregator;
        this.eventPublisher = eventPublisher;
    }

    @Transactional
    public VoteAck vote(String slug, Long questionId, VoteRequest req) {
        Survey survey =
                surveyRepository
                        .findByShareSlug(slug)
                        .orElseThrow(() -> notFound("Survey not found"));
        if (survey.getStatus() != SurveyStatus.LIVE) {
            throw conflict("This survey is not accepting responses");
        }
        if (survey.getActiveQuestionId() == null
                || !survey.getActiveQuestionId().equals(questionId)) {
            throw conflict("This question is not currently active");
        }
        Question question =
                questionRepository
                        .findByIdAndSurveyId(questionId, survey.getId())
                        .orElseThrow(() -> notFound("Question not found"));

        String token = req.participantToken().trim();
        List<Option> selected = validateAndResolve(question, req);

        // Idempotency: one participant may answer a given question exactly once.
        Boolean firstTime =
                redis.opsForValue()
                        .setIfAbsent(RedisKeys.dedup(questionId, token), "1", DEDUP_TTL);
        if (Boolean.FALSE.equals(firstTime)) {
            throw conflict("You have already responded to this question");
        }

        long surveyId = survey.getId();
        switch (question.getType()) {
            case SINGLE, MULTI -> {
                for (Option opt : selected) {
                    persist(question, token, opt, null, null);
                    redis.opsForHash()
                            .increment(
                                    RedisKeys.counts(surveyId, questionId),
                                    String.valueOf(opt.getId()),
                                    1);
                }
            }
            case RATING -> {
                persist(question, token, null, null, req.rating());
                redis.opsForHash().increment(RedisKeys.rating(surveyId, questionId), "sum", req.rating());
                redis.opsForHash().increment(RedisKeys.rating(surveyId, questionId), "count", 1);
            }
            case OPEN -> {
                String text = req.text().trim();
                persist(question, token, null, text, null);
                for (String word : WordTokenizer.tokenize(text)) {
                    redis.opsForHash().increment(RedisKeys.words(surveyId, questionId), word, 1);
                }
            }
        }
        redis.opsForValue().increment(RedisKeys.responders(surveyId, questionId));

        QuestionResultsView results = aggregator.aggregate(surveyId, question);
        // Broadcast only after this transaction commits.
        eventPublisher.publishEvent(new ResultsUpdatedEvent(slug, results));

        return new VoteAck("accepted", question.isShowResults() ? results : null);
    }

    private List<Option> validateAndResolve(Question question, VoteRequest req) {
        return switch (question.getType()) {
            case SINGLE -> {
                if (req.optionIds() == null || req.optionIds().size() != 1) {
                    throw badRequest("SINGLE questions require exactly one optionId");
                }
                yield List.of(resolveOption(question, req.optionIds().get(0)));
            }
            case MULTI -> {
                if (req.optionIds() == null || req.optionIds().isEmpty()) {
                    throw badRequest("MULTI questions require at least one optionId");
                }
                Set<Long> distinct = new LinkedHashSet<>(req.optionIds());
                List<Option> resolved = new ArrayList<>();
                for (Long id : distinct) {
                    resolved.add(resolveOption(question, id));
                }
                yield resolved;
            }
            case OPEN -> {
                if (req.text() == null || req.text().isBlank()) {
                    throw badRequest("OPEN questions require non-empty text");
                }
                if (req.text().length() > 4000) {
                    throw badRequest("Answer is too long");
                }
                yield List.of();
            }
            case RATING -> {
                if (req.rating() == null) {
                    throw badRequest("RATING questions require a rating");
                }
                if (req.rating() < question.getMinRating()
                        || req.rating() > question.getMaxRating()) {
                    throw badRequest(
                            "Rating must be between %d and %d"
                                    .formatted(question.getMinRating(), question.getMaxRating()));
                }
                yield List.of();
            }
        };
    }

    private Option resolveOption(Question question, Long optionId) {
        return question.getOptions().stream()
                .filter(o -> o.getId().equals(optionId))
                .findFirst()
                .orElseThrow(() -> badRequest("Option does not belong to this question"));
    }

    private void persist(
            Question question, String token, Option option, String text, Integer rating) {
        Response response = new Response();
        response.setQuestion(question);
        response.setParticipantToken(token);
        response.setOption(option);
        response.setTextAnswer(text);
        response.setRating(rating);
        responseRepository.save(response);
    }

    private ResponseStatusException notFound(String message) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, message);
    }

    private ResponseStatusException conflict(String message) {
        return new ResponseStatusException(HttpStatus.CONFLICT, message);
    }

    private ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
