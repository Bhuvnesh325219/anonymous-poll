package com.pollpulse.api.survey;

import com.pollpulse.api.domain.Option;
import com.pollpulse.api.domain.Question;
import com.pollpulse.api.domain.QuestionType;
import com.pollpulse.api.domain.Survey;
import com.pollpulse.api.domain.SurveyStatus;
import com.pollpulse.api.repository.QuestionRepository;
import com.pollpulse.api.survey.dto.CreateQuestionRequest;
import com.pollpulse.api.survey.dto.QuestionResponse;
import com.pollpulse.api.survey.dto.UpdateQuestionRequest;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** Question authoring (DRAFT only) and live show-results toggling. */
@Service
public class QuestionService {

    private final SurveyService surveyService;
    private final QuestionRepository questionRepository;

    @PersistenceContext private EntityManager entityManager;

    public QuestionService(SurveyService surveyService, QuestionRepository questionRepository) {
        this.surveyService = surveyService;
        this.questionRepository = questionRepository;
    }

    @Transactional
    public QuestionResponse addQuestion(Long surveyId, CreateQuestionRequest req) {
        Survey survey = surveyService.getEntity(surveyId);
        requireDraft(survey);
        validateTypeConstraints(req.type(), req.options(), req.minRating(), req.maxRating());

        Question question = new Question();
        question.setSurvey(survey);
        question.setType(req.type());
        question.setText(req.text().trim());
        question.setShowResults(req.showResults() == null || req.showResults());
        question.setPosition(survey.getQuestions().size() + 1);
        applyTypeSpecificFields(question, req.type(), req.options(), req.minRating(), req.maxRating());

        return QuestionResponse.from(questionRepository.save(question));
    }

    @Transactional
    public QuestionResponse updateQuestion(Long surveyId, Long questionId, UpdateQuestionRequest req) {
        Survey survey = surveyService.getEntity(surveyId);
        requireDraft(survey);
        validateTypeConstraints(req.type(), req.options(), req.minRating(), req.maxRating());

        Question question = getQuestion(surveyId, questionId);
        question.setType(req.type());
        question.setText(req.text().trim());
        if (req.showResults() != null) {
            question.setShowResults(req.showResults());
        }
        // Replace options. Flush the orphan-removal DELETEs before inserting the new
        // options, otherwise Hibernate orders the INSERTs first and collides with the
        // (question_id, position) unique constraint.
        question.getOptions().clear();
        entityManager.flush();
        applyTypeSpecificFields(question, req.type(), req.options(), req.minRating(), req.maxRating());

        return QuestionResponse.from(question);
    }

    @Transactional
    public void deleteQuestion(Long surveyId, Long questionId) {
        Survey survey = surveyService.getEntity(surveyId);
        requireDraft(survey);
        questionRepository.delete(getQuestion(surveyId, questionId));
    }

    /** Toggle result visibility for a question — allowed while DRAFT or LIVE, not CLOSED. */
    @Transactional
    public QuestionResponse setShowResults(Long surveyId, Long questionId, boolean showResults) {
        Survey survey = surveyService.getEntity(surveyId);
        if (survey.getStatus() == SurveyStatus.CLOSED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Cannot edit a closed survey");
        }
        Question question = getQuestion(surveyId, questionId);
        question.setShowResults(showResults);
        return QuestionResponse.from(question);
    }

    private Question getQuestion(Long surveyId, Long questionId) {
        return questionRepository
                .findByIdAndSurveyId(questionId, surveyId)
                .orElseThrow(
                        () ->
                                new ResponseStatusException(
                                        HttpStatus.NOT_FOUND,
                                        "Question does not belong to this survey"));
    }

    private void requireDraft(Survey survey) {
        if (survey.getStatus() != SurveyStatus.DRAFT) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Questions can only be edited while the survey is in DRAFT (currently "
                            + survey.getStatus()
                            + ")");
        }
    }

    private void applyTypeSpecificFields(
            Question question,
            QuestionType type,
            List<String> options,
            Integer minRating,
            Integer maxRating) {
        if (type == QuestionType.RATING) {
            question.setMinRating(minRating);
            question.setMaxRating(maxRating);
        } else {
            question.setMinRating(null);
            question.setMaxRating(null);
        }
        if (type == QuestionType.SINGLE || type == QuestionType.MULTI) {
            int position = 1;
            for (String text : options) {
                Option option = new Option();
                option.setQuestion(question);
                option.setText(text.trim());
                option.setPosition(position++);
                question.getOptions().add(option);
            }
        }
    }

    private void validateTypeConstraints(
            QuestionType type, List<String> options, Integer minRating, Integer maxRating) {
        boolean hasOptions = options != null && !options.isEmpty();
        switch (type) {
            case SINGLE, MULTI -> {
                if (options == null || options.size() < 2) {
                    throw badRequest("SINGLE/MULTI questions require at least 2 options");
                }
                if (minRating != null || maxRating != null) {
                    throw badRequest("Rating bounds are not allowed for SINGLE/MULTI questions");
                }
            }
            case OPEN -> {
                if (hasOptions) {
                    throw badRequest("OPEN questions must not have options");
                }
                if (minRating != null || maxRating != null) {
                    throw badRequest("Rating bounds are not allowed for OPEN questions");
                }
            }
            case RATING -> {
                if (hasOptions) {
                    throw badRequest("RATING questions must not have options");
                }
                if (minRating == null || maxRating == null) {
                    throw badRequest("RATING questions require minRating and maxRating");
                }
                if (minRating < 0) {
                    throw badRequest("minRating must be >= 0");
                }
                if (minRating >= maxRating) {
                    throw badRequest("minRating must be less than maxRating");
                }
            }
        }
    }

    private ResponseStatusException badRequest(String message) {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
    }
}
