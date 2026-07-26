import { Component, DestroyRef, computed, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { ParticipantService } from '../../core/services/participant.service';
import { RealtimeService } from '../../core/services/realtime.service';
import { getParticipantToken } from '../../core/participant-token';
import {
  ActiveQuestionView,
  QuestionResultsView,
  SurveyPublicView,
  VoteRequest,
} from '../../core/models/participant.model';
import { RealtimeMessage } from '../../core/models/realtime.model';
import { ResultsView } from '../../shared/results-view';
import { Spinner } from '../../shared/spinner';

@Component({
  selector: 'app-participant',
  imports: [FormsModule, ResultsView, Spinner],
  template: `
    <div class="p-wrap">
      <div class="p-card">
        @if (loading()) {
          <div class="loading"><app-spinner [size]="26" /> <span class="muted">Loading…</span></div>
        } @else if (notFound()) {
          <h2>Poll not found</h2>
          <p class="muted">Check the link and try again.</p>
        } @else if (survey(); as s) {
          <div class="p-head">
            <strong>{{ s.title }}</strong>
            <div class="p-head-right">
              @if (s.status === 'LIVE') {
                <span class="presence" title="People connected">👁 {{ presence() }}</span>
              }
              <span class="badge" [class.live]="s.status === 'LIVE'">{{ s.status }}</span>
            </div>
          </div>
          @if (s.description) {
            <p class="p-desc muted">{{ s.description }}</p>
          }

          @if (s.status === 'CLOSED') {
            <div class="center">
              <h2>This poll has ended</h2>
              <p class="muted">Thanks for taking part!</p>
            </div>
          } @else if (!active()) {
            <div class="center">
              <div class="pulse"></div>
              <h2>Waiting for the host…</h2>
              <p class="muted">The next question will appear here automatically.</p>
            </div>
          } @else if (active(); as q) {
            <h2 class="q-text">{{ q.text }}</h2>

            @if (hasVoted() || (q.showResults && showResultsInsteadOfForm())) {
              <app-results-view [results]="results()" />
              @if (hasVoted()) {
                <p class="muted thanks">✓ Your response was recorded.</p>
              }
            } @else {
              @if (error()) {
                <div class="alert">{{ error() }}</div>
              }

              @switch (q.type) {
                @case ('SINGLE') {
                  <div class="choices">
                    @for (o of q.options; track o.id) {
                      <button
                        class="choice"
                        [class.selected]="singleChoice() === o.id"
                        (click)="singleChoice.set(o.id)"
                      >
                        {{ o.text }}
                      </button>
                    }
                  </div>
                }
                @case ('MULTI') {
                  <div class="choices">
                    @for (o of q.options; track o.id) {
                      <button
                        class="choice"
                        [class.selected]="multiChoice().has(o.id)"
                        (click)="toggleMulti(o.id)"
                      >
                        {{ o.text }}
                      </button>
                    }
                  </div>
                }
                @case ('RATING') {
                  <div class="rating-row">
                    @for (n of ratingScale(); track n) {
                      <button
                        class="rating-btn"
                        [class.selected]="ratingValue() === n"
                        (click)="ratingValue.set(n)"
                      >
                        {{ n }}
                      </button>
                    }
                  </div>
                }
                @case ('OPEN') {
                  <textarea
                    class="open-input"
                    rows="3"
                    placeholder="Type your answer…"
                    [ngModel]="openText()"
                    (ngModelChange)="openText.set($event)"
                  ></textarea>
                }
              }

              <button class="btn submit" [disabled]="!canSubmit() || submitting()" (click)="submit()">
                @if (submitting()) {
                  <app-spinner />
                }
                {{ submitting() ? 'Sending…' : 'Submit' }}
              </button>
            }
          }
        }
      </div>
    </div>
  `,
  styles: [
    `
      .p-wrap {
        min-height: 100vh;
        display: grid;
        place-items: start center;
        padding: 1.5rem 1rem;
      }
      .p-card {
        width: 100%;
        max-width: 480px;
        background: #fff;
        border: 1px solid var(--border);
        border-radius: 16px;
        padding: 1.6rem;
        box-shadow: 0 10px 30px rgba(15, 23, 42, 0.08);
      }
      .p-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 1.2rem;
      }
      .p-head-right {
        display: flex;
        align-items: center;
        gap: 0.5rem;
      }
      .presence {
        font-size: 0.75rem;
        font-weight: 700;
        color: #15803d;
        background: #dcfce7;
        padding: 0.2rem 0.5rem;
        border-radius: 999px;
      }
      .badge {
        font-size: 0.7rem;
        font-weight: 700;
        padding: 0.2rem 0.5rem;
        border-radius: 999px;
        background: #e2e8f0;
        color: #475569;
      }
      .badge.live {
        background: #dcfce7;
        color: #15803d;
      }
      .p-desc {
        margin: -0.6rem 0 1.2rem;
        line-height: 1.5;
      }
      .q-text {
        margin: 0 0 1.2rem;
      }
      .center {
        text-align: center;
        padding: 2rem 0;
      }
      .choices {
        display: flex;
        flex-direction: column;
        gap: 0.6rem;
      }
      .choice {
        text-align: left;
        padding: 0.9rem 1rem;
        border: 2px solid var(--border);
        border-radius: 10px;
        background: #fff;
        font-size: 1rem;
        cursor: pointer;
      }
      .choice.selected {
        border-color: var(--primary);
        background: #eef2ff;
        font-weight: 600;
      }
      .rating-row {
        display: flex;
        gap: 0.5rem;
        flex-wrap: wrap;
      }
      .rating-btn {
        width: 48px;
        height: 48px;
        border: 2px solid var(--border);
        border-radius: 10px;
        background: #fff;
        font-size: 1.1rem;
        font-weight: 700;
        cursor: pointer;
      }
      .rating-btn.selected {
        border-color: var(--primary);
        background: var(--primary);
        color: #fff;
      }
      .open-input {
        width: 100%;
        padding: 0.8rem;
        border: 2px solid var(--border);
        border-radius: 10px;
        font-size: 1rem;
        font-family: inherit;
        resize: vertical;
      }
      .submit {
        width: 100%;
        margin-top: 1.2rem;
        padding: 0.9rem;
      }
      .thanks {
        margin-top: 1rem;
      }
      .pulse {
        width: 46px;
        height: 46px;
        margin: 0 auto 1rem;
        border-radius: 50%;
        background: var(--primary);
        animation: pulse 1.4s ease-in-out infinite;
      }
      @keyframes pulse {
        0%,
        100% {
          transform: scale(0.85);
          opacity: 0.6;
        }
        50% {
          transform: scale(1);
          opacity: 1;
        }
      }
    `,
  ],
})
export class Participant implements OnInit {
  private route = inject(ActivatedRoute);
  private api = inject(ParticipantService);
  private realtime = inject(RealtimeService);
  private destroyRef = inject(DestroyRef);

  private slug = '';
  private token = getParticipantToken();

  readonly loading = signal(true);
  readonly notFound = signal(false);
  readonly survey = signal<SurveyPublicView | null>(null);
  readonly active = signal<ActiveQuestionView | null>(null);
  readonly results = signal<QuestionResultsView | null>(null);
  readonly submitting = signal(false);
  readonly error = signal<string | null>(null);
  readonly presence = signal(0);
  private readonly voted = signal<Set<number>>(new Set());

  // form state
  readonly singleChoice = signal<number | null>(null);
  readonly multiChoice = signal<Set<number>>(new Set());
  readonly openText = signal('');
  readonly ratingValue = signal<number | null>(null);

  readonly hasVoted = computed(() => {
    const q = this.active();
    return q ? this.voted().has(q.id) : false;
  });

  readonly canSubmit = computed(() => {
    const q = this.active();
    if (!q) return false;
    switch (q.type) {
      case 'SINGLE':
        return this.singleChoice() !== null;
      case 'MULTI':
        return this.multiChoice().size > 0;
      case 'OPEN':
        return this.openText().trim().length > 0;
      case 'RATING':
        return this.ratingValue() !== null;
    }
  });

  ngOnInit(): void {
    this.slug = this.route.snapshot.paramMap.get('slug') ?? '';
    this.api.getPublicView(this.slug).subscribe({
      next: (v) => {
        this.survey.set(v);
        this.active.set(v.activeQuestion);
        this.loading.set(false);
        this.loadSnapshot();
      },
      error: (e) => {
        this.loading.set(false);
        if (e.status === 404) this.notFound.set(true);
      },
    });

    this.realtime
      .watchSurvey(this.slug)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((msg) => this.onRealtime(msg));
  }

  showResultsInsteadOfForm(): boolean {
    // Show live results (not the form) when the host reveals results and there is data.
    return this.results() !== null && (this.results()?.totalResponders ?? 0) > 0;
  }

  ratingScale(): number[] {
    const q = this.active();
    if (!q || q.minRating === null || q.maxRating === null) return [];
    const scale: number[] = [];
    for (let n = q.minRating; n <= q.maxRating; n++) scale.push(n);
    return scale;
  }

  toggleMulti(id: number): void {
    const next = new Set(this.multiChoice());
    next.has(id) ? next.delete(id) : next.add(id);
    this.multiChoice.set(next);
  }

  submit(): void {
    const q = this.active();
    if (!q || !this.canSubmit()) return;
    const req: VoteRequest = { participantToken: this.token };
    switch (q.type) {
      case 'SINGLE':
        req.optionIds = [this.singleChoice()!];
        break;
      case 'MULTI':
        req.optionIds = [...this.multiChoice()];
        break;
      case 'OPEN':
        req.text = this.openText().trim();
        break;
      case 'RATING':
        req.rating = this.ratingValue()!;
        break;
    }
    this.submitting.set(true);
    this.error.set(null);
    this.api.vote(this.slug, q.id, req).subscribe({
      next: (ack) => {
        this.markVoted(q.id);
        if (ack.results) this.results.set(ack.results);
        this.submitting.set(false);
      },
      error: (e) => {
        this.submitting.set(false);
        if (e.status === 409 && String(e.error?.message).includes('already')) {
          this.markVoted(q.id);
          this.loadSnapshot();
        } else {
          this.error.set(e?.error?.message ?? 'Could not submit your response.');
        }
      },
    });
  }

  private onRealtime(msg: RealtimeMessage): void {
    if (msg.type === 'QUESTION_CHANGED') {
      this.active.set(msg.payload as ActiveQuestionView | null);
      this.results.set(null);
      this.resetForm();
      this.loadSnapshot();
    } else if (msg.type === 'RESULTS_UPDATE') {
      const r = msg.payload as QuestionResultsView;
      if (this.active()?.id === r.questionId) this.results.set(r);
    } else if (msg.type === 'PRESENCE') {
      this.presence.set((msg.payload as { count: number }).count);
    } else if (msg.type === 'SURVEY_CLOSED') {
      const s = this.survey();
      if (s) this.survey.set({ ...s, status: 'CLOSED' });
      this.active.set(null);
    }
  }

  private loadSnapshot(): void {
    const q = this.active();
    if (!q || !q.showResults) return;
    this.api.getResults(this.slug, q.id).subscribe({
      next: (r) => this.results.set(r),
      error: () => {},
    });
  }

  private markVoted(qid: number): void {
    const next = new Set(this.voted());
    next.add(qid);
    this.voted.set(next);
  }

  private resetForm(): void {
    this.singleChoice.set(null);
    this.multiChoice.set(new Set());
    this.openText.set('');
    this.ratingValue.set(null);
  }
}
