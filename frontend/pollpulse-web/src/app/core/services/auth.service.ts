import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthOwner, AuthResponse, LoginRequest, RegisterRequest } from '../models/owner.model';

const TOKEN_KEY = 'pollpulse_token';
const OWNER_KEY = 'pollpulse_owner';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private base = environment.apiBaseUrl;

  /** Reactive current-owner state; null when logged out. */
  readonly currentOwner = signal<AuthOwner | null>(this.loadOwner());
  readonly isAuthenticated = computed(() => this.currentOwner() !== null);

  login(req: LoginRequest): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${this.base}/api/auth/login`, req)
      .pipe(tap((res) => this.store(res)));
  }

  register(req: RegisterRequest): Observable<AuthResponse> {
    return this.http
      .post<AuthResponse>(`${this.base}/api/auth/register`, req)
      .pipe(tap((res) => this.store(res)));
  }

  logout(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(OWNER_KEY);
    this.currentOwner.set(null);
    this.router.navigate(['/login']);
  }

  token(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  private store(res: AuthResponse): void {
    localStorage.setItem(TOKEN_KEY, res.token);
    const owner: AuthOwner = {
      id: res.ownerId,
      email: res.email,
      displayName: res.displayName,
    };
    localStorage.setItem(OWNER_KEY, JSON.stringify(owner));
    this.currentOwner.set(owner);
  }

  private loadOwner(): AuthOwner | null {
    const raw = localStorage.getItem(OWNER_KEY);
    return raw ? (JSON.parse(raw) as AuthOwner) : null;
  }
}
