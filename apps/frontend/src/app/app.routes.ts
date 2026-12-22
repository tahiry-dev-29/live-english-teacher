import { Route } from '@angular/router';

export const appRoutes: Route[] = [
  {
    path: '',
    redirectTo: 'home',
    pathMatch: 'full',
  },
  {
    path: 'login',
    title: 'Sign in · Live English Teacher',
    loadComponent: () =>
      import('./features/auth/login-page.component').then(
        (m) => m.LoginPageComponent,
      ),
  },
  {
    path: 'home',
    title: 'Live English Teacher',
    loadComponent: () =>
      import('./features/home/home-page.component').then(
        (m) => m.HomePageComponent,
      ),
  },
  {
    path: 'chat',
    loadComponent: () =>
      import('./features/chat/chat-page/chat-page.component').then(
        (m) => m.ChatPageComponent,
      ),
  },
  {
    path: 'chat/:sessionId',
    title: 'Chat',
    loadComponent: () =>
      import('./features/chat/chat-page/chat-page.component').then(
        (m) => m.ChatPageComponent,
      ),
  },
  {
    path: 'share/:sessionId',
    title: 'Shared Chat',
    loadComponent: () =>
      import('./features/chat/chat-page/chat-page.component').then(
        (m) => m.ChatPageComponent,
      ),
  },
  {
    path: '**',
    title: 'Not Found',
    loadComponent: () =>
      import('./shared/not-found-page/not-found-page.component').then(
        (m) => m.NotFoundPageComponent,
      ),
  },
];
