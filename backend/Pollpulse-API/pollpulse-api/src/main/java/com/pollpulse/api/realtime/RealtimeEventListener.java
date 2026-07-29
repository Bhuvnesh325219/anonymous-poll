package com.pollpulse.api.realtime;

import com.pollpulse.api.realtime.events.ActiveQuestionChangedEvent;
import com.pollpulse.api.realtime.events.ResultsUpdatedEvent;
import com.pollpulse.api.realtime.events.SurveyClosedEvent;
import java.util.Map;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.stereotype.Component;

/**
 * Turns domain events into realtime broadcasts, but only AFTER the originating
 * transaction commits — so participants never see state that later rolled back.
 */
@Component
public class RealtimeEventListener {

    private final RealtimePublisher publisher;

    public RealtimeEventListener(RealtimePublisher publisher) {
        this.publisher = publisher;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onActiveQuestionChanged(ActiveQuestionChangedEvent event) {
        publisher.publish(RealtimeMessage.survey("QUESTION_CHANGED", event.slug(), event.view()));
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onResultsUpdated(ResultsUpdatedEvent event) {
        publisher.publish(RealtimeMessage.survey("RESULTS_UPDATE", event.slug(), event.results()));
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onSurveyClosed(SurveyClosedEvent event) {
        publisher.publish(
                RealtimeMessage.survey("SURVEY_CLOSED", event.slug(), Map.of("slug", event.slug())));
    }
}
