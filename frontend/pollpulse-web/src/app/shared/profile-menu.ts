import { Component, HostListener, inject, signal } from '@angular/core';
import { AuthService } from '../core/services/auth.service';

/** Avatar button in the top-right that opens a profile popup with details + logout. */
@Component({
  selector: 'app-profile-menu',
  template: `
    <div class="pm" (click)="$event.stopPropagation()">
      <button class="pm-trigger" (click)="toggle()" [attr.aria-expanded]="open()" title="Profile">
        <span class="avatar">{{ initial() }}</span>
      </button>

      @if (open()) {
        <div class="pm-pop">
          <div class="pm-head">
            <span class="avatar lg">{{ initial() }}</span>
            <div class="pm-id">
              <div class="pm-name">{{ owner()?.displayName || 'Owner' }}</div>
              <div class="muted">{{ owner()?.email }}</div>
            </div>
          </div>
          <div class="pm-detail">
            <span class="muted">Owner ID</span>
            <span>#{{ owner()?.id }}</span>
          </div>
          <button class="btn btn-ghost pm-logout" (click)="logout()">Log out</button>
        </div>
      }
    </div>
  `,
  styles: [
    `
      .pm {
        position: relative;
      }
      .pm-trigger {
        border: none;
        background: none;
        cursor: pointer;
        padding: 0;
      }
      .avatar {
        display: inline-grid;
        place-items: center;
        width: 36px;
        height: 36px;
        border-radius: 50%;
        background: var(--primary);
        color: #fff;
        font-weight: 700;
        font-size: 0.95rem;
      }
      .avatar.lg {
        width: 44px;
        height: 44px;
        font-size: 1.2rem;
      }
      .pm-pop {
        position: absolute;
        top: calc(100% + 8px);
        right: 0;
        width: 250px;
        background: #fff;
        border: 1px solid var(--border);
        border-radius: 12px;
        box-shadow: 0 12px 30px rgba(15, 23, 42, 0.15);
        padding: 1rem;
        z-index: 50;
      }
      .pm-head {
        display: flex;
        align-items: center;
        gap: 0.7rem;
        margin-bottom: 0.8rem;
      }
      .pm-name {
        font-weight: 700;
      }
      .pm-id .muted {
        word-break: break-all;
      }
      .pm-detail {
        display: flex;
        justify-content: space-between;
        padding: 0.5rem 0;
        border-top: 1px solid var(--border);
        border-bottom: 1px solid var(--border);
        font-size: 0.9rem;
        margin-bottom: 0.8rem;
      }
      .pm-logout {
        width: 100%;
      }
    `,
  ],
})
export class ProfileMenu {
  private auth = inject(AuthService);
  readonly owner = this.auth.currentOwner;
  readonly open = signal(false);

  initial(): string {
    const o = this.owner();
    return (o?.displayName || o?.email || '?').charAt(0).toUpperCase();
  }

  toggle(): void {
    this.open.update((v) => !v);
  }

  logout(): void {
    this.open.set(false);
    this.auth.logout();
  }

  /** Close when clicking anywhere outside the menu (inner clicks stop propagation). */
  @HostListener('document:click')
  onDocumentClick(): void {
    if (this.open()) this.open.set(false);
  }
}
