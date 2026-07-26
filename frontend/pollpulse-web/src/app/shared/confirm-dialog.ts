import { Component, input, output } from '@angular/core';

/** Centered confirmation modal. Controlled by the parent via @if; emits confirm/cancel. */
@Component({
  selector: 'app-confirm-dialog',
  template: `
    <div class="cd-backdrop" (click)="cancel.emit()">
      <div class="cd" (click)="$event.stopPropagation()">
        <h3>{{ title() }}</h3>
        @if (message()) {
          <p class="cd-msg muted">{{ message() }}</p>
        }
        <div class="cd-actions">
          <button class="btn btn-ghost" (click)="cancel.emit()">{{ cancelLabel() }}</button>
          <button class="btn" [class.danger]="danger()" (click)="confirm.emit()">
            {{ confirmLabel() }}
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [
    `
      .cd-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.45);
        display: grid;
        place-items: center;
        z-index: 120;
        padding: 1rem;
      }
      .cd {
        width: 100%;
        max-width: 400px;
        background: #fff;
        border-radius: 14px;
        padding: 1.6rem;
        box-shadow: 0 20px 50px rgba(15, 23, 42, 0.25);
      }
      .cd h3 {
        margin: 0 0 0.6rem;
      }
      .cd-msg {
        margin: 0 0 1.3rem;
        line-height: 1.5;
      }
      .cd-actions {
        display: flex;
        justify-content: flex-end;
        gap: 0.6rem;
      }
    `,
  ],
})
export class ConfirmDialog {
  readonly title = input('Are you sure?');
  readonly message = input('');
  readonly confirmLabel = input('Confirm');
  readonly cancelLabel = input('Cancel');
  readonly danger = input(false);
  readonly confirm = output<void>();
  readonly cancel = output<void>();
}
