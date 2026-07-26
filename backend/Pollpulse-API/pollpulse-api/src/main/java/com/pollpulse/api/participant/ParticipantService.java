package com.pollpulse.api.participant;

import com.pollpulse.api.domain.Question;
import com.pollpulse.api.domain.Survey;
import com.pollpulse.api.domain.SurveyStatus;
import com.pollpulse.api.participant.dto.ActiveQuestionView;
import com.pollpulse.api.participant.dto.QuestionResultsView;
import com.pollpulse.api.participant.dto.SurveyPublicView;
import com.pollpulse.api.repository.QuestionRepository;
import com.pollpulse.api.repository.SurveyRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** Read-side for participants: current survey state and result snapshots (reconnect/late-join). */
@Service
public class ParticipantService {

    private final SurveyRepository surveyRepository;
    private final QuestionRepository questionRepository;
    private final ResultsAggregator aggregator;

    public ParticipantService(
            SurveyRepository surveyRepository,
            QuestionRepository questionRepository,
            ResultsAggregator aggregator) {
        this.surveyRepository = surveyRepository;
        this.questionRepository = questionRepository;
        this.aggregator = aggregator;
    }

    @Transactional(readOnly = true)
    public SurveyPublicView getPublicView(String slug) {
        Survey survey = loadSurvey(slug);
        ActiveQuestionView activeQuestion = null;
        if (survey.getStatus() == SurveyStatus.LIVE && survey.getActiveQuestionId() != null) {
            activeQuestion =
                    questionRepository
                            .findByIdAndSurveyId(survey.getActiveQuestionId(), survey.getId())
                            .map(ActiveQuestionView::from)
                            .orElse(null);
        }
        return new SurveyPublicView(
                survey.getShareSlug(),
                survey.getTitle(),
                survey.getDescription(),
                survey.getStatus(),
                survey.isResultsVisibleDefault(),
                activeQuestion);
    }

    @Transactional(readOnly = true)
    public QuestionResultsView getResults(String slug, Long questionId) {
        Survey survey = loadSurvey(slug);
        Question question =
                questionRepository
                        .findByIdAndSurveyId(questionId, survey.getId())
                        .orElseThrow(
                                () ->
                                        new ResponseStatusException(
                                                HttpStatus.NOT_FOUND, "Question not found"));
        if (!question.isShowResults()) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN, "Results are not visible for this question");
        }
        return aggregator.aggregate(survey.getId(), question);
    }

    private Survey loadSurvey(String slug) {
        return surveyRepository
                .findByShareSlug(slug)
                .orElseThrow(
                        () -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Survey not found"));
    }
}
