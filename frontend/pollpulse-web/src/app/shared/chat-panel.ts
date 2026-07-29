import {
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  OnInit,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ChatService } from '../core/services/chat.service';
import { RealtimeService } from '../core/services/realtime.service';
import { getParticipantToken } from '../core/participant-token';
import { ChatMessage } from '../core/models/chat.model';

const NICK_KEY = 'pollpulse_nickname';

/** Live chat room for a survey — anyone on the link can send/receive in real time. */
@Component({
  selector: 'app-chat-panel',
  imports: [FormsModule],
  template: `
    <div class="chat">
      <div class="chat-head">
        <span class="chat-title">💬 Live chat</span>
        <input
          class="nick"
          [ngModel]="nickname()"
          (ngModelChange)="nickname.set($event)"
          placeholder="Your name"
          maxlength="40"
          title="Your display name"
        />
      </div>

      <div class="chat-list" #list>
        @if (messages().length === 0) {
          <p class="muted empty">No messages yet — say hi 👋</p>
        }
        @for (m of messages(); track m.id) {
          <div class="msg" [class.mine]="isMine(m)">
            <div class="msg-meta">
              <span class="msg-sender">{{ m.sender }}</span>
              <span class="muted msg-time">{{ time(m.sentAt) }}</span>
            </div>
            <div class="msg-text">{{ m.text }}</div>
          </div>
        }
      </div>

      @if (error()) {
        <div class="chat-error">{{ error() }}</div>
      }

      <form class="chat-input" (ngSubmit)="send()">
        <input
          [ngModel]="draft()"
          (ngModelChange)="draft.set($event)"
          name="draft"
          placeholder="Type a message…"
          maxlength="500"
          autocomplete="off"
        />
        <button class="btn" type="submit" [disabled]="!draft().trim() || sending()">Send</button>
      </form>
    </div>
  `,
  styles: [
    `
      .chat {
        display: flex;
        flex-direction: column;
        border: 1px solid var(--border);
        border-radius: 12px;
        background: #fff;
        overflow: hidden;
      }
      .chat-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.6rem;
        padding: 0.7rem 0.9rem;
        border-bottom: 1px solid var(--border);
        background: #f8fafc;
      }
      .chat-title {
        font-weight: 700;
        font-size: 0.95rem;
      }
      .nick {
        width: 140px;
        padding: 0.35rem 0.5rem;
        border: 1px solid var(--border);
        border-radius: 8px;
        font-size: 0.85rem;
      }
      .chat-list {
        display: flex;
        flex-direction: column;
        gap: 0.55rem;
        padding: 0.9rem;
        height: 260px;
        overflow-y: auto;
      }
      .empty {
        margin: auto;
        text-align: center;
      }
      .msg {
        max-width: 85%;
        align-self: flex-start;
        background: #f1f5f9;
        border-radius: 10px;
        padding: 0.45rem 0.65rem;
      }
      .msg.mine {
        align-self: flex-end;
        background: #eef2ff;
      }
      .msg-meta {
        display: flex;
        gap: 0.5rem;
        align-items: baseline;
        margin-bottom: 0.15rem;
      }
      .msg-sender {
        font-weight: 700;
        font-size: 0.8rem;
        color: var(--primary);
      }
      .msg-time {
        font-size: 0.7rem;
      }
      .msg-text {
        font-size: 0.92rem;
        line-height: 1.35;
        word-break: break-word;
      }
      .chat-error {
        padding: 0.4rem 0.9rem;
        color: var(--danger-text);
        font-size: 0.82rem;
      }
      .chat-input {
        display: flex;
        gap: 0.5rem;
        padding: 0.7rem 0.9rem;
        border-top: 1px solid var(--border);
      }
      .chat-input input {
        flex: 1;
        padding: 0.55rem 0.7rem;
        border: 1px solid var(--border);
        border-radius: 8px;
        font-size: 0.95rem;
      }
      .chat-input .btn {
        padding: 0.55rem 1rem;
      }
    `,
  ],
})
export class ChatPanel implements OnInit {
  readonly slug = input.required<string>();

  private chat = inject(ChatService);
  private realtime = inject(RealtimeService);
  private destroyRef = inject(DestroyRef);
  private listEl = viewChild<ElementRef<HTMLDivElement>>('list');

  readonly messages = signal<ChatMessage[]>([]);
  readonly nickname = signal(this.loadNickname());
  readonly draft = signal('');
  readonly sending = signal(false);
  readonly error = signal<string | null>(null);

  private token = getParticipantToken();
  private seen = new Set<string>();

  ngOnInit(): void {
    const slug = this.slug();

    this.chat.history(slug).subscribe({
      next: (msgs) => {
        msgs.forEach((m) => this.seen.add(m.id));
        this.messages.set(msgs);
        this.scrollToBottom();
      },
      error: () => {},
    });

    this.realtime
      .watchRoom(slug)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((evt) => {
        if (evt.type !== 'CHAT_MESSAGE') return;
        const m = evt.payload as ChatMessage;
        if (this.seen.has(m.id)) return;
        this.seen.add(m.id);
        this.messages.update((list) => [...list, m]);
        this.scrollToBottom();
      });
  }

  send(): void {
    const text = this.draft().trim();
    const name = this.nickname().trim() || 'Guest';
    if (!text || this.sending()) return;
    this.saveNickname(name);
    this.sending.set(true);
    this.error.set(null);
    this.chat.send(this.slug(), { participantToken: this.token, sender: name, text }).subscribe({
      next: () => {
        this.draft.set('');
        this.sending.set(false);
      },
      error: (e) => {
        this.error.set(
          e?.status === 429 ? 'Slow down a moment…' : (e?.error?.message ?? 'Could not send.'),
        );
        this.sending.set(false);
      },
    });
  }

  isMine(m: ChatMessage): boolean {
    return m.sender === this.nickname().trim();
  }

  time(ms: number): string {
    return new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  private scrollToBottom(): void {
    setTimeout(() => {
      const el = this.listEl()?.nativeElement;
      if (el) el.scrollTop = el.scrollHeight;
    }, 0);
  }

  private loadNickname(): string {
    return (
      localStorage.getItem(NICK_KEY) || 'Guest-' + Math.floor(1000 + Math.random() * 9000)
    );
  }

  private saveNickname(name: string): void {
    localStorage.setItem(NICK_KEY, name);
  }
}
