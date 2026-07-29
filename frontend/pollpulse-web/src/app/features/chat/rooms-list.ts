import { Component, ElementRef, inject, OnInit, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { RoomService } from '../../core/services/room.service';
import { ChatRoom } from '../../core/models/room.model';
import { ProfileMenu } from '../../shared/profile-menu';
import { Spinner } from '../../shared/spinner';
import { ConfirmDialog } from '../../shared/confirm-dialog';

@Component({
  selector: 'app-rooms-list',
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
        <div class="bar-top">
          <h2>Chat Rooms</h2>
          <button class="btn" (click)="openCreate()">+ Create Chat Room</button>
        </div>

        @if (loading()) {
          <div class="loading"><app-spinner [size]="26" /> <span class="muted">Loading…</span></div>
        } @else if (rooms().length === 0) {
          <div class="empty">
            <p class="muted">No chat rooms yet.</p>
            <button class="btn" (click)="openCreate()">+ Create your first room</button>
          </div>
        } @else {
          <div class="room-list">
            @for (r of rooms(); track r.id) {
              <div class="room-row" (click)="open(r.id)">
                <div class="room-main">
                  <span class="room-name">{{ r.name }} <span class="room-id">(#{{ r.id }})</span></span>
                  <span class="muted">{{ formatDate(r.createdAt) }}</span>
                </div>
                <span class="badge" [class]="r.status.toLowerCase()">{{ r.status }}</span>
                <button class="icon-btn" title="Delete" (click)="askDelete(r, $event)">
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor"
                       stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M3 6h18" />
                    <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
                  </svg>
                </button>
              </div>
            }
          </div>
        }
      </main>
    </div>

    @if (showCreate()) {
      <div class="modal-backdrop" (click)="showCreate.set(false)">
        <div class="modal" (click)="$event.stopPropagation()">
          <h3>Create Chat Room</h3>
          <label>
            Name
            <input
              #nameInput
              class="modal-input"
              placeholder="e.g. Q&amp;A — Town Hall"
              [ngModel]="newName()"
              (ngModelChange)="newName.set($event)"
              (keyup.enter)="create()"
            />
          </label>
          @if (createError()) {
            <div class="alert">{{ createError() }}</div>
          }
          <div class="modal-actions">
            <button class="btn btn-ghost" (click)="showCreate.set(false)">Cancel</button>
            <button class="btn" [disabled]="!newName().trim() || creating()" (click)="create()">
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
        title="Delete this chat room?"
        [message]="'“' + p.name + '” and its messages will be removed.'"
        confirmLabel="Delete"
        [danger]="true"
        (confirm)="confirmDelete()"
        (cancel)="pendingDelete.set(null)"
      />
    }
  `,
  styles: [
    `
      .bar-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 1.2rem;
      }
      .bar-top h2 {
        margin: 0;
      }
      .room-list {
        display: flex;
        flex-direction: column;
        gap: 0.6rem;
      }
      .room-row {
        display: flex;
        align-items: center;
        gap: 1rem;
        padding: 1rem 1.2rem;
        background: #fff;
        border: 1px solid var(--border);
        border-radius: 10px;
        cursor: pointer;
      }
      .room-row:hover {
        border-color: var(--primary);
      }
      .room-main {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 0.2rem;
      }
      .room-name {
        font-weight: 600;
      }
      .room-id {
        color: var(--muted);
        font-weight: 400;
        font-size: 0.9rem;
      }
      .badge {
        font-size: 0.7rem;
        font-weight: 700;
        padding: 0.2rem 0.55rem;
        border-radius: 999px;
        background: #dcfce7;
        color: #15803d;
      }
      .badge.closed {
        background: #fee2e2;
        color: #b91c1c;
      }
      .icon-btn {
        display: inline-flex;
        border: none;
        background: none;
        cursor: pointer;
        padding: 0.4rem;
        border-radius: 8px;
        color: var(--muted);
      }
      .icon-btn:hover {
        background: #fee2e2;
        color: #dc2626;
      }
      .empty {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 1rem;
        padding: 2rem 0;
      }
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
export class RoomsList implements OnInit {
  private roomService = inject(RoomService);
  private router = inject(Router);
  private nameInput = viewChild<ElementRef<HTMLInputElement>>('nameInput');

  readonly rooms = signal<ChatRoom[]>([]);
  readonly loading = signal(true);
  readonly creating = signal(false);
  readonly newName = signal('');
  readonly showCreate = signal(false);
  readonly createError = signal<string | null>(null);
  readonly pendingDelete = signal<{ id: number; name: string } | null>(null);

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    this.loading.set(true);
    this.roomService.list().subscribe({
      next: (list) => {
        this.rooms.set(list);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  openCreate(): void {
    this.newName.set('');
    this.createError.set(null);
    this.showCreate.set(true);
    setTimeout(() => this.nameInput()?.nativeElement.focus(), 0);
  }

  create(): void {
    const name = this.newName().trim();
    if (!name) return;
    this.creating.set(true);
    this.createError.set(null);
    this.roomService.create({ name }).subscribe({
      next: (r) => this.router.navigate(['/rooms', r.id]),
      error: (e) => {
        this.createError.set(e?.error?.message ?? 'Could not create.');
        this.creating.set(false);
      },
    });
  }

  open(id: number): void {
    this.router.navigate(['/rooms', id]);
  }

  askDelete(r: ChatRoom, ev: Event): void {
    ev.stopPropagation();
    this.pendingDelete.set({ id: r.id, name: r.name });
  }

  confirmDelete(): void {
    const target = this.pendingDelete();
    if (!target) return;
    this.pendingDelete.set(null);
    this.roomService.remove(target.id).subscribe(() => this.reload());
  }

  formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
}
