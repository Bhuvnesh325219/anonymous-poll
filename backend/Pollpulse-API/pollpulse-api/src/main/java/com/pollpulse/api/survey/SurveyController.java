package com.pollpulse.api.survey;

import com.pollpulse.api.participant.dto.QuestionResultsView;
import com.pollpulse.api.security.OwnerPrincipal;
import com.pollpulse.api.survey.dto.CreateSurveyRequest;
import com.pollpulse.api.survey.dto.SetActiveQuestionRequest;
import com.pollpulse.api.survey.dto.SurveyResponse;
import com.pollpulse.api.survey.dto.SurveySummaryResponse;
import com.pollpulse.api.survey.dto.UpdateSurveyRequest;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Owner-facing survey management. All endpoints require an authenticated owner. */
@RestController
@RequestMapping("/api/surveys")
public class SurveyController {

    private final SurveyService surveyService;

    public SurveyController(SurveyService surveyService) {
        this.surveyService = surveyService;
    }

    @PostMapping
    public ResponseEntity<SurveyResponse> create(
            @AuthenticationPrincipal OwnerPrincipal principal,
            @Valid @RequestBody CreateSurveyRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(surveyService.create(principal.getId(), request));
    }

    @GetMapping
    public List<SurveySummaryResponse> list() {
        return surveyService.list();
    }

    @GetMapping("/{id}")
    public SurveyResponse get(@PathVariable Long id) {
        return surveyService.get(id);
    }

    /** Owner view of a question's results (durable, ignores the participant show-results flag). */
    @GetMapping("/{id}/questions/{questionId}/results")
    public QuestionResultsView questionResults(
            @PathVariable Long id, @PathVariable Long questionId) {
        return surveyService.getQuestionResults(id, questionId);
    }

    @PutMapping("/{id}")
    public SurveyResponse update(
            @PathVariable Long id, @Valid @RequestBody UpdateSurveyRequest request) {
        return surveyService.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        surveyService.delete(id);
    }

    @PostMapping("/{id}/publish")
    public SurveyResponse publish(@PathVariable Long id) {
        return surveyService.publish(id);
    }

    @PostMapping("/{id}/close")
    public SurveyResponse close(@PathVariable Long id) {
        return surveyService.close(id);
    }

    @PutMapping("/{id}/active-question")
    public SurveyResponse setActiveQuestion(
            @PathVariable Long id, @RequestBody SetActiveQuestionRequest request) {
        return surveyService.setActiveQuestion(id, request.questionId());
    }
}
