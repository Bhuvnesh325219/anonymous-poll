import {
  Component,
  ElementRef,
  computed,
  inject,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { SurveyService } from '../../core/services/survey.service';
import { SurveyStatus, SurveySummary } from '../../core/models/survey.model';
import { ProfileMenu } from '../../shared/profile-menu';
import { Spinner } from '../../shared/spinner';
import { ConfirmDialog } from '../../shared/confirm-dialog';

type StatusFilter = 'ALL' | SurveyStatus;

@Component({
  selector: 'app-dashboard',
  imports: [FormsModule, RouterLink, RouterLinkActive, ProfileMenu, Spinner, ConfirmDialog],
  template: `
    <div class="page">
      <header class="topbar">
        <span class="brand">
          <svg class="brand-icon" viewBox="0 0 32 32" width="22" height="22" aria-hidden="true">
            <rect width="32" height="32" rx="7" fill="#4f46e5" />
            <rect x="7" y="17" width="4.5" height="8" rx="1.6" fill="#fff" />
            <rect x="13.75" y="12" width="4.5" height="13" rx="1.6" fill="#fff" />
            <rect x="20.5" y="7" width="4.5" height="18" rx="1.6" fill="#fff" />
          </svg>
          <strong>PollPulse</strong>
        </span>
        <nav class="nav">
          <a routerLink="/dashboard" routerLinkActive="active">Polls</a>
          <a routerLink="/rooms" routerLinkActive="active">Chat Rooms</a>
        </nav>
        <div class="spacer"></div>
        <app-profile-menu />
      </header>

      <main class="content">
        <!-- Row 1: tabs (left) + create (right) -->
        <div class="bar bar-top">
          <div class="tabs">
            @for (f of filters; track f.key) {
              <button class="tab" [class.active]="filter() === f.key" (click)="filter.set(f.key)">
                {{ f.label }} <span class="count">{{ count(f.key) }}</span>
              </button>
            }
          </div>
          <button class="btn create-btn" (click)="openCreate()">+ Create PollPulse</button>
        </div>

        <!-- Row 2: search (left) -->
        <div class="bar bar-search">
          <span class="search-wrap">
            <svg
              class="search-icon"
              viewBox="0 0 24 24"
              width="18"
              height="18"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m21 21-4.35-4.35" />
            </svg>
            <input
              class="search-input"
              type="search"
              placeholder="Search by name, code"
              [ngModel]="search()"
              (ngModelChange)="search.set($event)"
            />
          </span>
        </div>

        <!-- Table -->
        @if (loading()) {
          <div class="loading"><app-spinner [size]="26" /> <span class="muted">Loading…</span></div>
        } @else if (surveys().length === 0) {
          <div class="empty">
            <p class="muted">No PollPulses yet.</p>
            <button class="btn" (click)="openCreate()">+ Create your first PollPulse</button>
          </div>
        } @else {
          <div class="table">
            <div class="thead">
              <div class="col-details">PollPulse details</div>
              <div class="col-status">Status</div>
              <div class="col-actions">Actions</div>
            </div>

            @if (filteredSurveys().length === 0) {
              <div class="no-match muted">
                @if (search().trim()) {
                  No PollPulses match “{{ search() }}”.
                } @else {
                  No {{ filterLabel().toLowerCase() }} PollPulses.
                }
              </div>
            } @else {
              @for (s of filteredSurveys(); track s.id) {
                <div class="trow" (click)="open(s.id)">
                  <div class="col-details">
                    <div class="s-title">
                      {{ s.title }} <span class="s-id">(#{{ s.id }})</span>
                    </div>
                    <div class="muted s-sub">
                      {{ s.questionCount }} question(s) · {{ formatDate(s.createdAt) }}
                    </div>
                  </div>
                  <div class="col-status">
                    <span class="status" [class]="s.status.toLowerCase()">
                      {{ statusLabel(s.status) }}
                    </span>
                  </div>
                  <div class="col-actions">
                    <button class="icon-btn" title="Delete" (click)="askDelete(s, $event)">
                      <svg
                        viewBox="0 0 24 24"
                        width="18"
                        height="18"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="2"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                      >
                        <path d="M3 6h18" />
                        <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
                        <line x1="10" y1="11" x2="10" y2="17" />
                        <line x1="14" y1="11" x2="14" y2="17" />
                      </svg>
                    </button>
                  </div>
                </div>
              }
            }
          </div>

          <div class="pager">
            <span class="muted">Page 1</span>
            <div class="pager-nav muted">
              <span class="disabled">‹ Previous</span>
              <span class="disabled">Next ›</span>
            </div>
          </div>
        }
      </main>
    </div>

    <!-- Create modal -->
    @if (showCreate()) {
      <div class="modal-backdrop" (click)="closeCreate()">
        <div class="modal" (click)="$event.stopPropagation()">
          <h3>Create PollPulse</h3>
          <label>
            Name
            <input
              #nameInput
              class="modal-input"
              placeholder="e.g. Team Retro"
              [ngModel]="newTitle()"
              (ngModelChange)="newTitle.set($event)"
              (keyup.enter)="create()"
            />
          </label>
          @if (createError()) {
            <div class="alert">{{ createError() }}</div>
          }
          <div class="modal-actions">
            <button class="btn btn-ghost" (click)="closeCreate()">Cancel</button>
            <button class="btn" [disabled]="!newTitle().trim() || creating()" (click)="create()">
              @if (creating()) {
                <app-spinner />
              }
              {{ creating() ? 'Creating…' : 'Create' }}
            </button>
          </div>
        </div>
      </div>
    }

    @if (pendingDelete(); as p) {
      <app-confirm-dialog
        title="Delete this PollPulse?"
        [message]="'“' + p.title + '” and all its questions and responses will be permanently deleted.'"
        confirmLabel="Delete"
        [danger]="true"
        (confirm)="confirmDelete()"
        (cancel)="pendingDelete.set(null)"
      />
    }
  `,
  styles: [
    `
      .bar {
        display: flex;
        align-items: center;
        gap: 0.8rem;
      }
      .bar-top {
        justify-content: space-between;
        margin-bottom: 1rem;
      }
      .tabs {
        display: flex;
        flex-wrap: wrap;
        gap: 0.4rem;
      }
      .tab {
        display: inline-flex;
        align-items: center;
        gap: 0.45rem;
        padding: 0.5rem 0.9rem;
        border: 1px solid transparent;
        border-radius: 10px;
        background: none;
        font-size: 0.95rem;
        font-weight: 600;
        color: var(--text);
        cursor: pointer;
      }
      .tab:hover {
        background: #f1f5f9;
      }
      .tab .count {
        font-size: 0.72rem;
        background: #e2e8f0;
        color: #475569;
        border-radius: 6px;
        padding: 0.05rem 0.4rem;
      }
      .tab.active {
        background: #eef2ff;
        border-color: #c7d2fe;
        color: var(--primary);
      }
      .tab.active .count {
        background: var(--primary);
        color: #fff;
      }
      .create-btn {
        white-space: nowrap;
      }
      .bar-search {
        margin-bottom: 1.2rem;
      }
      .search-wrap {
        position: relative;
        display: inline-flex;
        align-items: center;
        width: 100%;
        max-width: 420px;
      }
      .search-icon {
        position: absolute;
        left: 0.7rem;
        color: var(--muted);
        pointer-events: none;
      }
      .search-input {
        width: 100%;
        padding: 0.6rem 0.8rem 0.6rem 2.2rem;
        border: 1px solid var(--border);
        border-radius: 10px;
        font-size: 0.95rem;
      }
      .table {
        border: 1px solid var(--border);
        border-radius: 12px;
        overflow: hidden;
        background: #fff;
      }
      .thead,
      .trow {
        display: grid;
        grid-template-columns: 1fr 160px 90px;
        align-items: center;
        gap: 1rem;
        padding: 0.9rem 1.2rem;
      }
      .thead {
        font-size: 0.8rem;
        font-weight: 700;
        color: var(--muted);
        text-transform: uppercase;
        letter-spacing: 0.03em;
        border-bottom: 1px solid var(--border);
        background: #f8fafc;
      }
      .trow {
        border-bottom: 1px solid var(--border);
        cursor: pointer;
      }
      .trow:last-child {
        border-bottom: none;
      }
      .trow:hover {
        background: #f8fafc;
      }
      .s-title {
        font-weight: 600;
      }
      .s-id {
        color: var(--muted);
        font-weight: 400;
        font-size: 0.9rem;
      }
      .s-sub {
        margin-top: 0.2rem;
      }
      .col-actions {
        text-align: right;
      }
      .status {
        display: inline-flex;
        align-items: center;
        gap: 0.4rem;
        font-weight: 600;
        font-size: 0.9rem;
      }
      .status::before {
        content: '';
        width: 8px;
        height: 8px;
        border-radius: 50%;
        background: currentColor;
      }
      .status.live {
        color: #16a34a;
      }
      .status.draft {
        color: #64748b;
      }
      .status.closed {
        color: #b91c1c;
      }
      .icon-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border: none;
        background: none;
        cursor: pointer;
        padding: 0.4rem;
        border-radius: 8px;
        color: var(--muted);
        transition:
          background 0.15s,
          color 0.15s;
      }
      .icon-btn:hover {
        background: #fee2e2;
        color: #dc2626;
      }
      .no-match {
        padding: 1.5rem 1.2rem;
        text-align: center;
      }
      .pager {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 0.9rem 0.2rem;
      }
      .pager-nav {
        display: flex;
        gap: 1.2rem;
      }
      .pager-nav .disabled {
        opacity: 0.5;
      }
      .empty {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 1rem;
        padding: 2rem 0;
      }
      /* modal */
      .modal-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.45);
        display: grid;
        place-items: center;
        z-index: 100;
        padding: 1rem;
      }
      .modal {
        width: 100%;
        max-width: 400px;
        background: #fff;
        border-radius: 14px;
        padding: 1.6rem;
        display: flex;
        flex-direction: column;
        gap: 1rem;
        box-shadow: 0 20px 50px rgba(15, 23, 42, 0.25);
      }
      .modal h3 {
        margin: 0;
      }
      .modal label {
        display: flex;
        flex-direction: column;
        gap: 0.4rem;
        font-size: 0.85rem;
        font-weight: 600;
        color: var(--muted);
      }
      .modal-input {
        padding: 0.65rem 0.7rem;
        border: 1px solid var(--border);
        border-radius: 8px;
        font-size: 1rem;
      }
      .modal-actions {
        display: flex;
        justify-content: flex-end;
        gap: 0.6rem;
      }
    `,
  ],
})
export class Dashboard implements OnInit {
  private surveys_ = inject(SurveyService);
  private router = inject(Router);
  private nameInput = viewChild<ElementRef<HTMLInputElement>>('nameInput');

  readonly filters: { key: StatusFilter; label: string }[] = [
    { key: 'ALL', label: 'All' },
    { key: 'DRAFT', label: 'Draft' },
    { key: 'LIVE', label: 'Live' },
    { key: 'CLOSED', label: 'Closed' },
  ];

  readonly surveys = signal<SurveySummary[]>([]);
  readonly loading = signal(true);
  readonly creating = signal(false);
  readonly newTitle = signal('');
  readonly filter = signal<StatusFilter>('ALL');
  readonly search = signal('');
  readonly showCreate = signal(false);
  readonly createError = signal<string | null>(null);
  readonly pendingDelete = signal<{ id: number; title: string } | null>(null);

  readonly filteredSurveys = computed(() => {
    const f = this.filter();
    const q = this.search().trim().toLowerCase();
    let list = f === 'ALL' ? this.surveys() : this.surveys().filter((s) => s.status === f);
    if (q) list = list.filter((s) => s.title.toLowerCase().includes(q));
    return list;
  });

  readonly filterLabel = computed(
    () => this.filters.find((f) => f.key === this.filter())?.label ?? '',
  );

  count(key: StatusFilter): number {
    return key === 'ALL' ? this.surveys().length : this.surveys().filter((s) => s.status === key).length;
  }

  statusLabel(status: SurveyStatus): string {
    return status === 'LIVE' ? 'Active now' : status === 'DRAFT' ? 'Draft' : 'Ended';
  }

  formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    this.loading.set(true);
    this.surveys_.list().subscribe({
      next: (list) => {
        this.surveys.set(list);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  openCreate(): void {
    this.newTitle.set('');
    this.createError.set(null);
    this.showCreate.set(true);
    setTimeout(() => this.nameInput()?.nativeElement.focus(), 0);
  }

  closeCreate(): void {
    this.showCreate.set(false);
  }

  create(): void {
    const title = this.newTitle().trim();
    if (!title) return;
    this.creating.set(true);
    this.createError.set(null);
    this.surveys_.create({ title }).subscribe({
      next: (s) => this.router.navigate(['/surveys', s.id]),
      error: (e) => {
        this.createError.set(e?.error?.message ?? 'Could not create.');
        this.creating.set(false);
      },
    });
  }

  open(id: number): void {
    this.router.navigate(['/surveys', id]);
  }

  askDelete(s: SurveySummary, ev: Event): void {
    ev.stopPropagation();
    this.pendingDelete.set({ id: s.id, title: s.title });
  }

  confirmDelete(): void {
    const target = this.pendingDelete();
    if (!target) return;
    this.pendingDelete.set(null);
    this.surveys_.remove(target.id).subscribe(() => this.reload());
  }
}
