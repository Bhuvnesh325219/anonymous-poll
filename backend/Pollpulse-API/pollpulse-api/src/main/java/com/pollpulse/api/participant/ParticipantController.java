package com.pollpulse.api.participant;

import com.pollpulse.api.participant.dto.QuestionResultsView;
import com.pollpulse.api.participant.dto.SurveyPublicView;
import com.pollpulse.api.participant.dto.VoteAck;
import com.pollpulse.api.participant.dto.VoteRequest;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Public, unauthenticated participant API (join by slug, vote, fetch result snapshots). */
@RestController
@RequestMapping("/api/public/surveys")
public class ParticipantController {

    private final ParticipantService participantService;
    private final VoteService voteService;

    public ParticipantController(ParticipantService participantService, VoteService voteService) {
        this.participantService = participantService;
        this.voteService = voteService;
    }

    @GetMapping("/{slug}")
    public SurveyPublicView get(@PathVariable String slug) {
        return participantService.getPublicView(slug);
    }

    @GetMapping("/{slug}/questions/{questionId}/results")
    public QuestionResultsView results(
            @PathVariable String slug, @PathVariable Long questionId) {
        return participantService.getResults(slug, questionId);
    }

    @PostMapping("/{slug}/questions/{questionId}/vote")
    public VoteAck vote(
            @PathVariable String slug,
            @PathVariable Long questionId,
            @Valid @RequestBody VoteRequest request) {
        return voteService.vote(slug, questionId, request);
    }
}
