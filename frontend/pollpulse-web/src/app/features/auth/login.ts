import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { Spinner } from '../../shared/spinner';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, Spinner],
  template: `
    <div class="auth-wrap">
      <form class="auth-card" [formGroup]="form" (ngSubmit)="submit()">
        <h1>PollPulse</h1>
        <p class="muted">Sign in to your owner account</p>

        @if (error()) {
          <div class="alert">{{ error() }}</div>
        }

        <label>
          Email
          <input type="email" formControlName="email" autocomplete="username" />
        </label>
        <label>
          Password
          <input type="password" formControlName="password" autocomplete="current-password" />
        </label>

        <button class="btn" type="submit" [disabled]="loading() || form.invalid">
          @if (loading()) {
            <app-spinner />
          }
          {{ loading() ? 'Signing in…' : 'Sign in' }}
        </button>

        <p class="muted">No account? <a routerLink="/register">Create one</a></p>
      </form>
    </div>
  `,
})
export class Login {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);

  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]],
  });

  submit(): void {
    if (this.form.invalid) {
      return;
    }
    this.loading.set(true);
    this.error.set(null);
    this.auth.login(this.form.getRawValue()).subscribe({
      next: () => this.router.navigate(['/dashboard']),
      error: (err) => {
        this.error.set(err?.error?.message ?? 'Login failed. Check your credentials.');
        this.loading.set(false);
      },
    });
  }
}
