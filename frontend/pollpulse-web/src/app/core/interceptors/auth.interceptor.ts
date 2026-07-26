import { HttpInterceptorFn } from '@angular/common/http';

/**
 * Attaches the owner JWT to API calls. Skips the public auth + participant endpoints,
 * which must remain unauthenticated. Reads the token from storage directly to avoid a
 * circular dependency with AuthService.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = localStorage.getItem('pollpulse_token');
  const isAuthCall = req.url.includes('/api/auth/');
  const isPublicCall = req.url.includes('/api/public/');

  if (token && !isAuthCall && !isPublicCall) {
    req = req.clone({ setHeaders: { Authorization: `Bearer ${token}` } });
  }
  return next(req);
};
