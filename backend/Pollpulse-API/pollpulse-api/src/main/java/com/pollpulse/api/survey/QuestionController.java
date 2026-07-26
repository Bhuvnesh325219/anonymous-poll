package com.pollpulse.api.survey;

import com.pollpulse.api.survey.dto.CreateQuestionRequest;
import com.pollpulse.api.survey.dto.QuestionResponse;
import com.pollpulse.api.survey.dto.ShowResultsRequest;
import com.pollpulse.api.survey.dto.UpdateQuestionRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

/** Question authoring nested under a survey. Requires an authenticated owner. */
@RestController
@RequestMapping("/api/surveys/{surveyId}/questions")
public class QuestionController {

    private final QuestionService questionService;

    public QuestionController(QuestionService questionService) {
        this.questionService = questionService;
    }

    @PostMapping
    public ResponseEntity<QuestionResponse> add(
            @PathVariable Long surveyId, @Valid @RequestBody CreateQuestionRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(questionService.addQuestion(surveyId, request));
    }

    @PutMapping("/{questionId}")
    public QuestionResponse update(
            @PathVariable Long surveyId,
            @PathVariable Long questionId,
            @Valid @RequestBody UpdateQuestionRequest request) {
        return questionService.updateQuestion(surveyId, questionId, request);
    }

    @DeleteMapping("/{questionId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long surveyId, @PathVariable Long questionId) {
        questionService.deleteQuestion(surveyId, questionId);
    }

    @PatchMapping("/{questionId}/show-results")
    public QuestionResponse setShowResults(
            @PathVariable Long surveyId,
            @PathVariable Long questionId,
            @Valid @RequestBody ShowResultsRequest request) {
        return questionService.setShowResults(surveyId, questionId, request.showResults());
    }
}
