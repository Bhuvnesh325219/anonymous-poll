import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

/** Blocks owner routes unless a JWT is present; otherwise redirects to /login. */
export const authGuard: CanActivateFn = () => {
  const router = inject(Router);
  return localStorage.getItem('pollpulse_token') ? true : router.createUrlTree(['/login']);
};
