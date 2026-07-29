import { Injectable } from '@angular/core';
import { RxStomp } from '@stomp/rx-stomp';
import { map, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { RealtimeMessage } from '../models/realtime.model';

/**
 * Thin RxStomp wrapper. The STOMP connection is lazily activated on first use and
 * auto-reconnects; subscribing to a survey topic yields typed realtime messages.
 */
@Injectable({ providedIn: 'root' })
export class RealtimeService {
  private rxStomp = new RxStomp();
  private started = false;

  private ensureStarted(): void {
    if (this.started) {
      return;
    }
    this.rxStomp.configure({ brokerURL: environment.wsUrl, reconnectDelay: 3000 });
    this.rxStomp.activate();
    this.started = true;
  }

  /** Stream of realtime events for a survey (QUESTION_CHANGED / RESULTS_UPDATE / SURVEY_CLOSED). */
  watchSurvey(slug: string): Observable<RealtimeMessage> {
    return this.watch(`/topic/surveys/${slug}`);
  }

  /** Stream of realtime events for a chat room (CHAT_MESSAGE / PRESENCE). */
  watchRoom(slug: string): Observable<RealtimeMessage> {
    return this.watch(`/topic/rooms/${slug}`);
  }

  private watch(destination: string): Observable<RealtimeMessage> {
    this.ensureStarted();
    return this.rxStomp
      .watch(destination)
      .pipe(map((frame) => JSON.parse(frame.body) as RealtimeMessage));
  }

  get connectionState$() {
    return this.rxStomp.connectionState$;
  }
}
