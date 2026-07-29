import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { RoomService } from '../../core/services/room.service';
import { RealtimeService } from '../../core/services/realtime.service';
import { RoomPublicView } from '../../core/models/room.model';
import { RealtimeMessage } from '../../core/models/realtime.model';
import { Spinner } from '../../shared/spinner';
import { ChatPanel } from '../../shared/chat-panel';

@Component({
  selector: 'app-room-view',
  imports: [Spinner, ChatPanel],
  template: `
    <div class="rv-wrap">
      <div class="rv-inner">
        @if (loading()) {
          <div class="loading"><app-spinner [size]="26" /> <span class="muted">Loading…</span></div>
        } @else if (notFound()) {
          <div class="card center">
            <h2>Room not found</h2>
            <p class="muted">Check the link and try again.</p>
          </div>
        } @else if (room(); as r) {
          <div class="rv-head">
            <strong>{{ r.name }}</strong>
            <div class="rv-right">
              <span class="presence">👁 {{ presence() }}</span>
              <span class="badge" [class.closed]="r.status === 'CLOSED'">{{ r.status }}</span>
            </div>
          </div>
          @if (r.status === 'CLOSED') {
            <p class="muted closed-note">This room is closed — you can read the messages but can't send new ones.</p>
          }
          <app-chat-panel [slug]="r.slug" />
        }
      </div>
    </div>
  `,
  styles: [
    `
      .rv-wrap {
        min-height: 100vh;
        display: grid;
        place-items: start center;
        padding: 1.5rem 1rem;
      }
      .rv-inner {
        width: 100%;
        max-width: 480px;
      }
      .rv-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 0.8rem;
      }
      .rv-right {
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
        padding: 0.2rem 0.55rem;
        border-radius: 999px;
        background: #dcfce7;
        color: #15803d;
      }
      .badge.closed {
        background: #fee2e2;
        color: #b91c1c;
      }
      .closed-note {
        margin: 0 0 0.8rem;
      }
      .card {
        background: #fff;
        border: 1px solid var(--border);
        border-radius: 14px;
        padding: 1.6rem;
      }
      .center {
        text-align: center;
      }
    `,
  ],
})
export class RoomView implements OnInit {
  private route = inject(ActivatedRoute);
  private roomService = inject(RoomService);
  private realtime = inject(RealtimeService);
  private destroyRef = inject(DestroyRef);

  readonly loading = signal(true);
  readonly notFound = signal(false);
  readonly room = signal<RoomPublicView | null>(null);
  readonly presence = signal(0);

  ngOnInit(): void {
    const slug = this.route.snapshot.paramMap.get('slug') ?? '';
    this.roomService.getPublic(slug).subscribe({
      next: (r) => {
        this.room.set(r);
        this.loading.set(false);
        this.realtime
          .watchRoom(slug)
          .pipe(takeUntilDestroyed(this.destroyRef))
          .subscribe((msg: RealtimeMessage) => {
            if (msg.type === 'PRESENCE') {
              this.presence.set((msg.payload as { count: number }).count);
            } else if (msg.type === 'SURVEY_CLOSED') {
              // (rooms use their own close; no-op here)
            }
          });
      },
      error: (e) => {
        this.loading.set(false);
        if (e.status === 404) this.notFound.set(true);
      },
    });
  }
}
