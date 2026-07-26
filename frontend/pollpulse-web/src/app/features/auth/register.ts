import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { Spinner } from '../../shared/spinner';

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink, Spinner],
  template: `
    <div class="auth-wrap">
      <form class="auth-card" [formGroup]="form" (ngSubmit)="submit()">
        <h1>Create account</h1>
        <p class="muted">Set up a new PollPulse owner</p>

        @if (error()) {
          <div class="alert">{{ error() }}</div>
        }

        <label>
          Display name
          <input type="text" formControlName="displayName" autocomplete="name" />
        </label>
        <label>
          Email
          <input type="email" formControlName="email" autocomplete="username" />
        </label>
        <label>
          Password
          <input type="password" formControlName="password" autocomplete="new-password" />
          <small class="muted">At least 8 characters.</small>
        </label>

        <button class="btn" type="submit" [disabled]="loading() || form.invalid">
          @if (loading()) {
            <app-spinner />
          }
          {{ loading() ? 'Creating…' : 'Create account' }}
        </button>

        <p class="muted">Already have an account? <a routerLink="/login">Sign in</a></p>
      </form>
    </div>
  `,
})
export class Register {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    displayName: [''],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
  });

  submit(): void {
    if (this.form.invalid) {
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    this.auth.register(this.form.getRawValue()).subscribe({
      next: () => this.router.navigate(['/dashboard']),
      error: (err) => {
        this.error.set(err?.error?.message ?? 'Registration failed.');
        this.loading.set(false);
      },
    });
  }
}
