import { Component, DestroyRef, computed, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import QRCode from 'qrcode';
import { SurveyService } from '../../core/services/survey.service';
import { RealtimeService } from '../../core/services/realtime.service';
import {
  CreateQuestionRequest,
  QuestionDto,
  QuestionType,
  Survey,
} from '../../core/models/survey.model';
import { QuestionResultsView } from '../../core/models/participant.model';
import { RealtimeMessage } from '../../core/models/realtime.model';
import { ResultsView } from '../../shared/results-view';
import { ProfileMenu } from '../../shared/profile-menu';
import { Spinner } from '../../shared/spinner';
import { ConfirmDialog } from '../../shared/confirm-dialog';

@Component({
  selector: 'app-survey-detail',
  imports: [FormsModule, RouterLink, ResultsView, ProfileMenu, Spinner, ConfirmDialog],
  template: `
    <div class="page">
      <header class="topbar">
        <a routerLink="/dashboard" class="btn btn-ghost">← Back</a>
        <span class="brand">
          <svg class="brand-icon" viewBox="0 0 32 32" width="22" height="22" aria-hidden="true">
            <rect width="32" height="32" rx="7" fill="#4f46e5" />
            <rect x="7" y="17" width="4.5" height="8" rx="1.6" fill="#fff" />
            <rect x="13.75" y="12" width="4.5" height="13" rx="1.6" fill="#fff" />
            <rect x="20.5" y="7" width="4.5" height="18" rx="1.6" fill="#fff" />
          </svg>
          <strong>PollPulse</strong>
        </span>
        <div class="spacer"></div>
        <app-profile-menu />
      </header>

      <main class="content">
        @if (survey(); as sv) {
          <div class="head">
            <h2>{{ sv.title }}</h2>
            <span class="badge" [class]="sv.status.toLowerCase()">{{ sv.status }}</span>
          </div>

          @if (actionError()) {
            <div class="alert">{{ actionError() }}</div>
          }

          <!-- ============ DRAFT: builder ============ -->
          @if (sv.status === 'DRAFT') {
            <section class="card">
              <h3>Details</h3>
              <div class="details-form">
                <label>
                  Title
                  <input
                    [ngModel]="editTitle()"
                    (ngModelChange)="editTitle.set($event)"
                    maxlength="255"
                  />
                </label>
                <label>
                  Description <span class="muted">(optional)</span>
                  <textarea
                    rows="3"
                    maxlength="1000"
                    placeholder="What is this poll about?"
                    [ngModel]="editDescription()"
                    (ngModelChange)="editDescription.set($event)"
                  ></textarea>
                </label>
                @if (detailsError()) {
                  <div class="alert">{{ detailsError() }}</div>
                }
                <div class="details-actions">
                  <button
                    class="btn"
                    [disabled]="!editTitle().trim() || savingDetails()"
                    (click)="saveDetails()"
                  >
                    @if (savingDetails()) {
                      <app-spinner />
                    }
                    Save details
                  </button>
                  @if (detailsSaved()) {
                    <span class="saved muted">Saved ✓</span>
                  }
                </div>
              </div>
            </section>

            <section class="card">
              <h3>Questions</h3>
              @if (sv.questions.length === 0) {
                <p class="muted">No questions yet. Add your first one below.</p>
              } @else {
                <div class="q-list">
                  @for (q of sv.questions; track q.id) {
                    <div class="q-item" [class.editing]="editingId() === q.id">
                      <div>
                        <span class="q-type">{{ q.type }}</span>
                        <span class="q-txt">{{ q.text }}</span>
                        @if (q.options.length) {
                          <span class="muted"> — {{ optionText(q.options) }}</span>
                        }
                        @if (q.type === 'RATING') {
                          <span class="muted"> — {{ q.minRating }}–{{ q.maxRating }}</span>
                        }
                      </div>
                      <div class="q-actions">
                        <button class="btn btn-ghost sm" (click)="startEdit(q)">Edit</button>
                        <button class="btn btn-ghost sm del" (click)="deleteQuestion(q.id)">
                          Delete
                        </button>
                      </div>
                    </div>
                  }
                </div>
              }
            </section>

            <section class="card">
              <h3>{{ editingId() ? 'Edit question' : 'Add a question' }}</h3>
              <div class="form-grid">
                <label>
                  Type
                  <select [ngModel]="qType()" (ngModelChange)="qType.set($event)">
                    <option value="SINGLE">Single choice</option>
                    <option value="MULTI">Multiple choice</option>
                    <option value="OPEN">Open text (word cloud)</option>
                    <option value="RATING">Rating</option>
                  </select>
                </label>
                <label>
                  Question text
                  <input [ngModel]="qText()" (ngModelChange)="qText.set($event)" />
                </label>
                @if (qType() === 'SINGLE' || qType() === 'MULTI') {
                  <div class="full opt-block">
                    <span class="opt-title">Options</span>
                    <div class="opt-list">
                      @for (opt of qOptionList(); track $index) {
                        <div class="opt-row">
                          <input
                            [ngModel]="opt"
                            (ngModelChange)="updateOption($index, $event)"
                            [placeholder]="'Option ' + ($index + 1)"
                          />
                          <button
                            type="button"
                            class="btn btn-ghost opt-del"
                            [disabled]="qOptionList().length <= 2"
                            (click)="removeOption($index)"
                            title="Remove option"
                          >
                            ✕
                          </button>
                        </div>
                      }
                    </div>
                    <button type="button" class="btn btn-ghost add-opt" (click)="addOption()">
                      + Add option
                    </button>
                  </div>
                }
                @if (qType() === 'RATING') {
                  <label>
                    Min
                    <input type="number" [ngModel]="qMin()" (ngModelChange)="qMin.set(+$event)" />
                  </label>
                  <label>
                    Max
                    <input type="number" [ngModel]="qMax()" (ngModelChange)="qMax.set(+$event)" />
                  </label>
                }
              </div>
              @if (qError()) {
                <div class="alert">{{ qError() }}</div>
              }
              <div class="form-actions">
                <button class="btn" [disabled]="saving()" (click)="saveQuestion()">
                  @if (saving()) {
                    <app-spinner />
                  }
                  {{ editingId() ? 'Save changes' : 'Add question' }}
                </button>
                @if (editingId()) {
                  <button class="btn btn-ghost" (click)="cancelEdit()">Cancel</button>
                }
              </div>
            </section>

            <button
              class="btn publish"
              [disabled]="sv.questions.length === 0 || busy()"
              (click)="publish()"
            >
              @if (busy()) {
                <app-spinner />
              }
              🚀 Publish &amp; go live
            </button>
          }

          <!-- ============ LIVE: console ============ -->
          @if (sv.status === 'LIVE') {
            <section class="card share">
              <div class="share-head">
                <h3>Share this poll</h3>
                <span class="presence" title="People connected right now">
                  👁 {{ presence() }} connected
                </span>
              </div>
              <div class="share-body">
                @if (qrDataUrl(); as qr) {
                  <img class="qr" [src]="qr" alt="Join QR code" width="150" height="150" />
                }
                <div class="share-info">
                  <div class="share-row">
                    <code class="link">{{ shareLink() }}</code>
                    <button class="btn btn-ghost" (click)="copyLink()">
                      {{ copied() ? 'Copied ✓' : 'Copy' }}
                    </button>
                  </div>
                  <p class="muted">Scan the QR or share the link — no login required to join.</p>
                </div>
              </div>
            </section>

            <section class="card">
              <h3>Run the poll</h3>
              <p class="muted hint">
                <strong>Present</strong> controls what participants see. Click a question to
                <strong>view its results</strong> — that doesn't change what's being presented.
              </p>
              <div class="q-list">
                @for (q of sv.questions; track q.id) {
                  <div
                    class="q-item selectable"
                    [class.active]="sv.activeQuestionId === q.id"
                    [class.selected]="selectedId() === q.id"
                  >
                    <button class="q-select" (click)="selectQuestion(q.id)">
                      <span class="q-type">{{ q.type }}</span>
                      <span class="q-txt">{{ q.text }}</span>
                      @if (sv.activeQuestionId === q.id) {
                        <span class="live-tag">● PRESENTING</span>
                      }
                    </button>
                    <div class="q-actions">
                      <label class="toggle muted">
                        <input
                          type="checkbox"
                          [checked]="q.showResults"
                          (change)="toggleShowResults(q.id, $event)"
                        />
                        results
                      </label>
                      @if (sv.activeQuestionId === q.id) {
                        <button class="btn btn-ghost sm" (click)="stopPresenting()">■ Stop</button>
                      } @else {
                        <button class="btn sm" (click)="present(q.id)">▶ Present</button>
                      }
                    </div>
                  </div>
                }
              </div>
            </section>

            @if (selectedId()) {
              <section class="card">
                <h3>Results — {{ selectedText() }}</h3>
                <app-results-view [results]="viewResults()" />
              </section>
            }

            <button class="btn danger" [disabled]="busy()" (click)="askClose()">
              @if (busy()) {
                <app-spinner />
              }
              ■ Close poll
            </button>
          }

          <!-- ============ CLOSED: past results ============ -->
          @if (sv.status === 'CLOSED') {
            <section class="card">
              <h3>Final results</h3>
              <p class="muted">This poll is closed. Click a question to see its results.</p>
              <div class="q-list">
                @for (q of sv.questions; track q.id) {
                  <button
                    class="q-item selectable full-btn"
                    [class.selected]="selectedId() === q.id"
                    (click)="selectQuestion(q.id)"
                  >
                    <span class="q-type">{{ q.type }}</span>
                    <span class="q-txt">{{ q.text }}</span>
                  </button>
                }
              </div>
            </section>

            @if (selectedId()) {
              <section class="card">
                <h3>Results — {{ selectedText() }}</h3>
                <app-results-view [results]="viewResults()" />
              </section>
            }
          }
        } @else if (loading()) {
          <div class="loading"><app-spinner [size]="26" /> <span class="muted">Loading…</span></div>
        }
      </main>
    </div>

    @if (showCloseConfirm()) {
      <app-confirm-dialog
        title="Close this poll?"
        message="Participants can no longer respond once it's closed."
        confirmLabel="Close poll"
        [danger]="true"
        (confirm)="confirmClose()"
        (cancel)="showCloseConfirm.set(false)"
      />
    }
  `,
  styles: [
    `
      .head {
        display: flex;
        align-items: center;
        gap: 1rem;
        margin-bottom: 1rem;
      }
      .head h2 {
        margin: 0;
      }
      .badge {
        font-size: 0.7rem;
        font-weight: 700;
        padding: 0.2rem 0.55rem;
        border-radius: 999px;
        background: #e2e8f0;
        color: #475569;
      }
      .badge.live {
        background: #dcfce7;
        color: #15803d;
      }
      .badge.closed {
        background: #fee2e2;
        color: #b91c1c;
      }
      .card {
        background: #fff;
        border: 1px solid var(--border);
        border-radius: 12px;
        padding: 1.2rem 1.4rem;
        margin-bottom: 1.2rem;
      }
      .card h3 {
        margin: 0 0 0.9rem;
      }
      .hint {
        margin-top: -0.4rem;
      }
      .q-list {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
      }
      .q-item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
        padding: 0.7rem 0.9rem;
        border: 1px solid var(--border);
        border-radius: 8px;
      }
      .q-item.active {
        background: #eef2ff;
      }
      .q-item.selected {
        border-color: var(--primary);
        box-shadow: 0 0 0 1px var(--primary);
      }
      .q-item.editing {
        border-color: var(--primary);
      }
      .q-select {
        flex: 1;
        display: flex;
        align-items: center;
        gap: 0.5rem;
        background: none;
        border: none;
        text-align: left;
        cursor: pointer;
        padding: 0;
        font: inherit;
      }
      .full-btn {
        width: 100%;
        background: #fff;
        cursor: pointer;
        font: inherit;
      }
      .q-type {
        font-size: 0.68rem;
        font-weight: 700;
        color: #fff;
        background: var(--primary);
        padding: 0.12rem 0.4rem;
        border-radius: 5px;
      }
      .q-actions {
        display: flex;
        align-items: center;
        gap: 0.7rem;
      }
      .toggle {
        display: flex;
        align-items: center;
        gap: 0.3rem;
        font-size: 0.85rem;
      }
      .live-tag {
        color: #15803d;
        font-weight: 700;
        font-size: 0.75rem;
      }
      .sm {
        padding: 0.4rem 0.7rem;
        font-size: 0.85rem;
      }
      .form-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 0.9rem;
        margin-bottom: 1rem;
      }
      .form-grid label {
        display: flex;
        flex-direction: column;
        gap: 0.3rem;
        font-size: 0.85rem;
        font-weight: 600;
        color: var(--muted);
      }
      .form-grid .full {
        grid-column: 1 / -1;
      }
      .form-grid input,
      .form-grid select,
      .form-grid textarea {
        padding: 0.55rem 0.6rem;
        border: 1px solid var(--border);
        border-radius: 8px;
        font-size: 0.95rem;
        font-family: inherit;
      }
      .form-actions {
        display: flex;
        gap: 0.6rem;
      }
      .del {
        color: #b91c1c;
      }
      .publish,
      .danger {
        width: 100%;
        padding: 0.9rem;
        font-size: 1rem;
      }
      .danger {
        background: #dc2626;
      }
      .danger:hover:not(:disabled) {
        background: #b91c1c;
      }
      .share .share-row {
        display: flex;
        gap: 0.6rem;
        align-items: center;
      }
      .link {
        flex: 1;
        padding: 0.6rem 0.8rem;
        background: #f1f5f9;
        border-radius: 8px;
        font-size: 0.9rem;
        overflow-x: auto;
        white-space: nowrap;
      }
      .share-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 0.9rem;
      }
      .share-head h3 {
        margin: 0;
      }
      .presence {
        display: inline-flex;
        align-items: center;
        gap: 0.3rem;
        font-size: 0.85rem;
        font-weight: 700;
        color: #15803d;
        background: #dcfce7;
        padding: 0.25rem 0.6rem;
        border-radius: 999px;
      }
      .share-body {
        display: flex;
        gap: 1.2rem;
        align-items: center;
      }
      .qr {
        border: 1px solid var(--border);
        border-radius: 8px;
        flex-shrink: 0;
      }
      .share-info {
        flex: 1;
        min-width: 0;
      }
      @media (max-width: 520px) {
        .share-body {
          flex-direction: column;
          align-items: stretch;
        }
      }
      .details-form {
        display: flex;
        flex-direction: column;
        gap: 0.9rem;
      }
      .details-form label {
        display: flex;
        flex-direction: column;
        gap: 0.35rem;
        font-size: 0.85rem;
        font-weight: 600;
        color: var(--muted);
      }
      .details-form input,
      .details-form textarea {
        padding: 0.6rem 0.7rem;
        border: 1px solid var(--border);
        border-radius: 8px;
        font-size: 0.95rem;
        font-family: inherit;
      }
      .details-actions {
        display: flex;
        align-items: center;
        gap: 0.8rem;
      }
      .saved {
        color: #15803d;
        font-weight: 600;
      }
      .opt-block {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
      }
      .opt-title {
        font-size: 0.85rem;
        font-weight: 600;
        color: var(--muted);
      }
      .opt-list {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
      }
      .opt-row {
        display: flex;
        gap: 0.5rem;
        align-items: center;
      }
      .opt-row input {
        flex: 1;
        padding: 0.55rem 0.6rem;
        border: 1px solid var(--border);
        border-radius: 8px;
        font-size: 0.95rem;
      }
      .opt-del {
        padding: 0.45rem 0.7rem;
        line-height: 1;
      }
      .add-opt {
        align-self: flex-start;
        font-size: 0.85rem;
      }
    `,
  ],
})
export class SurveyDetail implements OnInit {
  private route = inject(ActivatedRoute);
  private surveys = inject(SurveyService);
  private realtime = inject(RealtimeService);
  private destroyRef = inject(DestroyRef);

  private id = 0;
  private subscribedSlug: string | null = null;

  readonly survey = signal<Survey | null>(null);
  readonly loading = signal(true);
  readonly busy = signal(false);
  readonly saving = signal(false);
  readonly copied = signal(false);
  readonly qrDataUrl = signal<string | null>(null);
  readonly presence = signal(0);
  readonly showCloseConfirm = signal(false);
  readonly qError = signal<string | null>(null);
  readonly actionError = signal<string | null>(null);

  // survey details form (DRAFT)
  readonly editTitle = signal('');
  readonly editDescription = signal('');
  readonly savingDetails = signal(false);
  readonly detailsError = signal<string | null>(null);
  readonly detailsSaved = signal(false);
  private detailsInitialized = false;

  // add / edit question form
  readonly editingId = signal<number | null>(null);
  readonly qType = signal<QuestionType>('SINGLE');
  readonly qText = signal('');
  readonly qOptionList = signal<string[]>(['', '']);
  readonly qMin = signal(1);
  readonly qMax = signal(5);

  // viewing (owner inspecting a question's results — independent of presenting)
  readonly selectedId = signal<number | null>(null);
  readonly viewResults = signal<QuestionResultsView | null>(null);

  readonly selectedText = computed(() => {
    const id = this.selectedId();
    return this.survey()?.questions.find((q) => q.id === id)?.text ?? '';
  });

  ngOnInit(): void {
    this.id = Number(this.route.snapshot.paramMap.get('id'));
    this.load();
  }

  shareLink(): string {
    const slug = this.survey()?.shareSlug;
    return slug ? `${location.origin}/p/${slug}` : '';
  }

  optionText(options: { text: string }[]): string {
    return options.map((o) => o.text).join(', ');
  }

  // ---- question builder (DRAFT) ----
  startEdit(q: QuestionDto): void {
    this.editingId.set(q.id);
    this.qType.set(q.type);
    this.qText.set(q.text);
    this.qOptionList.set(q.options.length ? q.options.map((o) => o.text) : ['', '']);
    this.qMin.set(q.minRating ?? 1);
    this.qMax.set(q.maxRating ?? 5);
    this.qError.set(null);
  }

  cancelEdit(): void {
    this.resetQForm();
  }

  saveQuestion(): void {
    const req: CreateQuestionRequest = { type: this.qType(), text: this.qText().trim() };
    if (!req.text) {
      this.qError.set('Question text is required.');
      return;
    }
    if (req.type === 'SINGLE' || req.type === 'MULTI') {
      req.options = this.qOptionList()
        .map((s) => s.trim())
        .filter(Boolean);
    }
    if (req.type === 'RATING') {
      req.minRating = this.qMin();
      req.maxRating = this.qMax();
    }
    this.saving.set(true);
    this.qError.set(null);
    const editing = this.editingId();
    const call = editing
      ? this.surveys.updateQuestion(this.id, editing, req)
      : this.surveys.addQuestion(this.id, req);
    call.subscribe({
      next: () => {
        this.resetQForm();
        this.saving.set(false);
        this.load();
      },
      error: (e) => {
        this.qError.set(e?.error?.message ?? 'Could not save the question.');
        this.saving.set(false);
      },
    });
  }

  deleteQuestion(qid: number): void {
    this.surveys.deleteQuestion(this.id, qid).subscribe(() => {
      if (this.editingId() === qid) this.resetQForm();
      this.load();
    });
  }

  addOption(): void {
    this.qOptionList.update((list) => [...list, '']);
  }

  removeOption(index: number): void {
    this.qOptionList.update((list) => list.filter((_, i) => i !== index));
  }

  updateOption(index: number, value: string): void {
    this.qOptionList.update((list) => list.map((o, i) => (i === index ? value : o)));
  }

  // ---- lifecycle ----
  publish(): void {
    this.busy.set(true);
    this.actionError.set(null);
    this.surveys.publish(this.id).subscribe({
      next: () => {
        this.busy.set(false);
        this.load();
      },
      error: (e) => {
        this.actionError.set(e?.error?.message ?? 'Could not publish.');
        this.busy.set(false);
      },
    });
  }

  askClose(): void {
    this.showCloseConfirm.set(true);
  }

  confirmClose(): void {
    this.showCloseConfirm.set(false);
    this.busy.set(true);
    this.surveys.close(this.id).subscribe({
      next: () => {
        this.busy.set(false);
        this.load();
      },
      error: () => this.busy.set(false),
    });
  }

  // ---- presenting (server state: what participants see) ----
  present(qid: number): void {
    this.surveys.setActiveQuestion(this.id, qid).subscribe(() => this.load());
  }

  stopPresenting(): void {
    this.surveys.setActiveQuestion(this.id, null).subscribe(() => this.load());
  }

  toggleShowResults(qid: number, ev: Event): void {
    const checked = (ev.target as HTMLInputElement).checked;
    this.surveys.setShowResults(this.id, qid, checked).subscribe(() => this.load());
  }

  // ---- viewing (client state: which question's results the owner inspects) ----
  selectQuestion(qid: number): void {
    this.selectedId.set(qid);
    this.viewResults.set(null);
    this.loadResults(qid);
  }

  copyLink(): void {
    navigator.clipboard.writeText(this.shareLink()).then(() => {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1500);
    });
  }

  saveDetails(): void {
    const title = this.editTitle().trim();
    if (!title) return;
    this.savingDetails.set(true);
    this.detailsError.set(null);
    this.detailsSaved.set(false);
    this.surveys.update(this.id, { title, description: this.editDescription().trim() }).subscribe({
      next: () => {
        this.savingDetails.set(false);
        this.detailsSaved.set(true);
        this.load();
        setTimeout(() => this.detailsSaved.set(false), 2000);
      },
      error: (e) => {
        this.detailsError.set(e?.error?.message ?? 'Could not save details.');
        this.savingDetails.set(false);
      },
    });
  }

  private load(): void {
    this.surveys.get(this.id).subscribe({
      next: (s) => {
        this.survey.set(s);
        this.loading.set(false);
        if (!this.detailsInitialized) {
          this.editTitle.set(s.title);
          this.editDescription.set(s.description ?? '');
          this.detailsInitialized = true;
        }
        if (s.shareSlug && this.subscribedSlug !== s.shareSlug) {
          this.subscribeRealtime(s.shareSlug);
        }
        this.generateQr(s.status === 'LIVE' ? this.shareLink() : '');
        // default the viewed question once (presenting, else first) without clobbering a choice
        if (
          (s.status === 'LIVE' || s.status === 'CLOSED') &&
          s.questions.length &&
          this.selectedId() === null
        ) {
          this.selectQuestion(s.activeQuestionId ?? s.questions[0].id);
        }
      },
      error: () => this.loading.set(false),
    });
  }

  private subscribeRealtime(slug: string): void {
    this.subscribedSlug = slug;
    this.realtime
      .watchSurvey(slug)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((msg) => this.onRealtime(msg));
  }

  private onRealtime(msg: RealtimeMessage): void {
    if (msg.type === 'RESULTS_UPDATE') {
      const r = msg.payload as QuestionResultsView;
      if (this.selectedId() === r.questionId) this.viewResults.set(r);
    } else if (msg.type === 'PRESENCE') {
      this.presence.set((msg.payload as { count: number }).count);
    } else if (msg.type === 'QUESTION_CHANGED' || msg.type === 'SURVEY_CLOSED') {
      this.load();
    }
  }

  private generateQr(link: string): void {
    if (!link) {
      this.qrDataUrl.set(null);
      return;
    }
    QRCode.toDataURL(link, { width: 150, margin: 1 })
      .then((url) => this.qrDataUrl.set(url))
      .catch(() => this.qrDataUrl.set(null));
  }

  private loadResults(qid: number): void {
    this.surveys.getQuestionResults(this.id, qid).subscribe({
      next: (r) => this.viewResults.set(r),
      error: () => {},
    });
  }

  private resetQForm(): void {
    this.editingId.set(null);
    this.qText.set('');
    this.qOptionList.set(['', '']);
    this.qType.set('SINGLE');
    this.qMin.set(1);
    this.qMax.set(5);
    this.qError.set(null);
  }
}
