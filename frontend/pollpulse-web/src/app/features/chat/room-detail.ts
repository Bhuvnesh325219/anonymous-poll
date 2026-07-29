import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import QRCode from 'qrcode';
import { RoomService } from '../../core/services/room.service';
import { RealtimeService } from '../../core/services/realtime.service';
import { ChatRoom } from '../../core/models/room.model';
import { RealtimeMessage } from '../../core/models/realtime.model';
import { ProfileMenu } from '../../shared/profile-menu';
import { Spinner } from '../../shared/spinner';
import { ConfirmDialog } from '../../shared/confirm-dialog';
import { ChatPanel } from '../../shared/chat-panel';

@Component({
  selector: 'app-room-detail',
  imports: [RouterLink, ProfileMenu, Spinner, ConfirmDialog, ChatPanel],
  template: `
    <div class="page">
      <header class="topbar">
        <a routerLink="/rooms" class="btn btn-ghost">← Rooms</a>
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
        @if (room(); as r) {
          <div class="head">
            <h2>{{ r.name }}</h2>
            <span class="badge" [class.closed]="r.status === 'CLOSED'">{{ r.status }}</span>
          </div>

          @if (r.status === 'OPEN') {
            <section class="card share">
              <div class="share-head">
                <h3>Invite people</h3>
                <span class="presence" title="People in the room">👁 {{ presence() }} here</span>
              </div>
              <div class="share-body">
                @if (qrDataUrl(); as qr) {
                  <img class="qr" [src]="qr" alt="Join QR code" width="150" height="150" />
                }
                <div class="share-info">
                  <div class="share-row">
                    <code class="link">{{ joinLink() }}</code>
                    <button class="btn btn-ghost" (click)="copyLink()">
                      {{ copied() ? 'Copied ✓' : 'Copy' }}
                    </button>
                  </div>
                  <p class="muted">Anyone with this link can join and chat — no login needed.</p>
                </div>
              </div>
            </section>

            <app-chat-panel class="room-chat" [slug]="r.shareSlug!" />

            <button class="btn danger" (click)="showClose.set(true)">■ Close room</button>
          } @else {
            <section class="card">
              <p class="muted">This room is closed — no one can send new messages.</p>
            </section>
            <app-chat-panel class="room-chat" [slug]="r.shareSlug!" />
          }
        } @else if (loading()) {
          <div class="loading"><app-spinner [size]="26" /> <span class="muted">Loading…</span></div>
        }
      </main>
    </div>

    @if (showClose()) {
      <app-confirm-dialog
        title="Close this room?"
        message="People can no longer send messages once it's closed."
        confirmLabel="Close room"
        [danger]="true"
        (confirm)="confirmClose()"
        (cancel)="showClose.set(false)"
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
      .share-row {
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
      .room-chat {
        display: block;
        margin-bottom: 1.2rem;
      }
      .danger {
        width: 100%;
        padding: 0.9rem;
        background: #dc2626;
      }
      .danger:hover {
        background: #b91c1c;
      }
      @media (max-width: 520px) {
        .share-body {
          flex-direction: column;
          align-items: stretch;
        }
      }
    `,
  ],
})
export class RoomDetail implements OnInit {
  private route = inject(ActivatedRoute);
  private roomService = inject(RoomService);
  private realtime = inject(RealtimeService);
  private destroyRef = inject(DestroyRef);

  private id = 0;
  private subscribedSlug: string | null = null;

  readonly room = signal<ChatRoom | null>(null);
  readonly loading = signal(true);
  readonly presence = signal(0);
  readonly copied = signal(false);
  readonly showClose = signal(false);

  ngOnInit(): void {
    this.id = Number(this.route.snapshot.paramMap.get('id'));
    this.load();
  }

  joinLink(): string {
    const slug = this.room()?.shareSlug;
    return slug ? `${location.origin}/r/${slug}` : '';
  }

  copyLink(): void {
    navigator.clipboard.writeText(this.joinLink()).then(() => {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1500);
    });
  }

  confirmClose(): void {
    this.showClose.set(false);
    this.roomService.close(this.id).subscribe(() => this.load());
  }

  private load(): void {
    this.roomService.get(this.id).subscribe({
      next: (r) => {
        this.room.set(r);
        this.loading.set(false);
        if (r.shareSlug && this.subscribedSlug !== r.shareSlug) {
          this.subscribedSlug = r.shareSlug;
          this.realtime
            .watchRoom(r.shareSlug)
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((msg: RealtimeMessage) => {
              if (msg.type === 'PRESENCE') {
                this.presence.set((msg.payload as { count: number }).count);
              }
            });
          this.generateQr();
        }
      },
      error: () => this.loading.set(false),
    });
  }

  private generateQr(): void {
    const link = this.joinLink();
    if (!link) return;
    QRCode.toDataURL(link, { width: 150, margin: 1 })
      .then((url) => this.qrDataUrl.set(url))
      .catch(() => {});
  }

  readonly qrDataUrl = signal<string | null>(null);
}
