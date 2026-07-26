package com.pollpulse.api.survey;

import com.pollpulse.api.domain.AuthMode;
import com.pollpulse.api.domain.Question;
import com.pollpulse.api.domain.Survey;
import com.pollpulse.api.domain.SurveyStatus;
import com.pollpulse.api.participant.ResultsAggregator;
import com.pollpulse.api.participant.dto.ActiveQuestionView;
import com.pollpulse.api.participant.dto.QuestionResultsView;
import com.pollpulse.api.realtime.events.ActiveQuestionChangedEvent;
import com.pollpulse.api.realtime.events.SurveyClosedEvent;
import com.pollpulse.api.repository.OwnerRepository;
import com.pollpulse.api.repository.QuestionRepository;
import com.pollpulse.api.repository.SurveyRepository;
import com.pollpulse.api.security.SecurityUtils;
import com.pollpulse.api.survey.dto.CreateSurveyRequest;
import com.pollpulse.api.survey.dto.SurveyResponse;
import com.pollpulse.api.survey.dto.SurveySummaryResponse;
import com.pollpulse.api.survey.dto.UpdateSurveyRequest;
import java.util.List;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** Survey lifecycle and metadata management. All owners may manage all surveys. */
@Service
public class SurveyService {

    private static final int SLUG_LENGTH = 8;
    private static final int SLUG_MAX_ATTEMPTS = 10;

    private final SurveyRepository surveyRepository;
    private final OwnerRepository ownerRepository;
    private final QuestionRepository questionRepository;
    private final SlugGenerator slugGenerator;
    private final ApplicationEventPublisher eventPublisher;
    private final ResultsAggregator resultsAggregator;

    public SurveyService(
            SurveyRepository surveyRepository,
            OwnerRepository ownerRepository,
            QuestionRepository questionRepository,
            SlugGenerator slugGenerator,
            ApplicationEventPublisher eventPublisher,
            ResultsAggregator resultsAggregator) {
        this.surveyRepository = surveyRepository;
        this.ownerRepository = ownerRepository;
        this.questionRepository = questionRepository;
        this.slugGenerator = slugGenerator;
        this.eventPublisher = eventPublisher;
        this.resultsAggregator = resultsAggregator;
    }

    @Transactional(readOnly = true)
    public QuestionResultsView getQuestionResults(Long surveyId, Long questionId) {
        getEntity(surveyId); // 404 if the survey does not exist
        Question question =
                questionRepository
                        .findByIdAndSurveyId(questionId, surveyId)
                        .orElseThrow(
                                () ->
                                        new ResponseStatusException(
                                                HttpStatus.NOT_FOUND, "Question not found"));
        return resultsAggregator.aggregateFromDb(question);
    }

    @Transactional
    public SurveyResponse create(Long ownerId, CreateSurveyRequest req) {
        Survey survey = new Survey();
        survey.setOwner(ownerRepository.getReferenceById(ownerId));
        survey.setTitle(req.title().trim());
        survey.setDescription(clean(req.description()));
        survey.setAuthMode(req.authMode() != null ? req.authMode() : AuthMode.ANON);
        survey.setResultsVisibleDefault(Boolean.TRUE.equals(req.resultsVisibleDefault()));
        survey.setStatus(SurveyStatus.DRAFT);
        return SurveyResponse.from(surveyRepository.save(survey));
    }

    @Transactional(readOnly = true)
    public List<SurveySummaryResponse> list() {
        return surveyRepository
                .findByOwnerIdOrderByCreatedAtDesc(SecurityUtils.currentOwnerId())
                .stream()
                .map(SurveySummaryResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public SurveyResponse get(Long id) {
        return SurveyResponse.from(getEntity(id));
    }

    @Transactional
    public SurveyResponse update(Long id, UpdateSurveyRequest req) {
        Survey survey = getEntity(id);
        if (survey.getStatus() == SurveyStatus.CLOSED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Cannot edit a closed survey");
        }
        survey.setTitle(req.title().trim());
        survey.setDescription(clean(req.description()));
        if (req.authMode() != null) {
            survey.setAuthMode(req.authMode());
        }
        if (req.resultsVisibleDefault() != null) {
            survey.setResultsVisibleDefault(req.resultsVisibleDefault());
        }
        return SurveyResponse.from(survey);
    }

    @Transactional
    public void delete(Long id) {
        surveyRepository.delete(getEntity(id));
    }

    @Transactional
    public SurveyResponse publish(Long id) {
        Survey survey = getEntity(id);
        requireStatus(survey, SurveyStatus.DRAFT, "publish");
        if (survey.getQuestions().isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST, "Cannot publish a survey with no questions");
        }
        survey.setShareSlug(generateUniqueSlug());
        survey.setStatus(SurveyStatus.LIVE);
        survey.setActiveQuestionId(null); // lobby until the owner starts the flow
        return SurveyResponse.from(survey);
    }

    @Transactional
    public SurveyResponse close(Long id) {
        Survey survey = getEntity(id);
        requireStatus(survey, SurveyStatus.LIVE, "close");
        survey.setStatus(SurveyStatus.CLOSED); // share URL no longer accepts responses
        survey.setActiveQuestionId(null);
        eventPublisher.publishEvent(new SurveyClosedEvent(survey.getShareSlug()));
        return SurveyResponse.from(survey);
    }

    @Transactional
    public SurveyResponse setActiveQuestion(Long id, Long questionId) {
        Survey survey = getEntity(id);
        requireStatus(survey, SurveyStatus.LIVE, "set the active question");
        ActiveQuestionView view = null;
        if (questionId == null) {
            survey.setActiveQuestionId(null);
        } else {
            Question question =
                    questionRepository
                            .findByIdAndSurveyId(questionId, id)
                            .orElseThrow(
                                    () ->
                                            new ResponseStatusException(
                                                    HttpStatus.NOT_FOUND,
                                                    "Question does not belong to this survey"));
            survey.setActiveQuestionId(question.getId());
            view = ActiveQuestionView.from(question);
        }
        eventPublisher.publishEvent(new ActiveQuestionChangedEvent(survey.getShareSlug(), view));
        return SurveyResponse.from(survey);
    }

    /** Package-private: shared with QuestionService. Enforces owner scoping. */
    Survey getEntity(Long id) {
        Survey survey =
                surveyRepository
                        .findById(id)
                        .orElseThrow(
                                () ->
                                        new ResponseStatusException(
                                                HttpStatus.NOT_FOUND, "Survey not found"));
        if (!survey.getOwner().getId().equals(SecurityUtils.currentOwnerId())) {
            // Hide existence of other owners' surveys.
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Survey not found");
        }
        return survey;
    }

    private String clean(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private void requireStatus(Survey survey, SurveyStatus expected, String action) {
        if (survey.getStatus() != expected) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Survey must be %s to %s (currently %s)"
                            .formatted(expected, action, survey.getStatus()));
        }
    }

    private String generateUniqueSlug() {
        for (int attempt = 0; attempt < SLUG_MAX_ATTEMPTS; attempt++) {
            String slug = slugGenerator.generate(SLUG_LENGTH);
            if (!surveyRepository.existsByShareSlug(slug)) {
                return slug;
            }
        }
        throw new ResponseStatusException(
                HttpStatus.INTERNAL_SERVER_ERROR, "Could not generate a unique share slug");
    }
}
