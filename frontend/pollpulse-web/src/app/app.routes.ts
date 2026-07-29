import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  {
    path: 'login',
    loadComponent: () => import('./features/auth/login').then((m) => m.Login),
  },
  {
    path: 'register',
    loadComponent: () => import('./features/auth/register').then((m) => m.Register),
  },
  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadComponent: () => import('./features/owner/dashboard').then((m) => m.Dashboard),
  },
  {
    path: 'surveys/:id',
    canActivate: [authGuard],
    loadComponent: () => import('./features/owner/survey-detail').then((m) => m.SurveyDetail),
  },
  {
    path: 'p/:slug',
    loadComponent: () => import('./features/participant/participant').then((m) => m.Participant),
  },
  {
    path: 'rooms',
    canActivate: [authGuard],
    loadComponent: () => import('./features/chat/rooms-list').then((m) => m.RoomsList),
  },
  {
    path: 'rooms/:id',
    canActivate: [authGuard],
    loadComponent: () => import('./features/chat/room-detail').then((m) => m.RoomDetail),
  },
  {
    path: 'r/:slug',
    loadComponent: () => import('./features/chat/room-view').then((m) => m.RoomView),
  },
  { path: '**', redirectTo: 'dashboard' },
];
