import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { CookieService } from 'ngx-cookie-service';
import { API_URLS } from '@shared/constants/api-config';
import { AuthService } from './auth.service';
import { MemoryOwnerService } from '@features/user-data/services/memory-owner.service';

describe('AuthService', () => {
  let service: AuthService;
  let http: HttpTestingController;
  let owner: MemoryOwnerService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideHttpClient(),
        provideHttpClientTesting(),
        CookieService,
      ],
    });
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
    owner = TestBed.inject(MemoryOwnerService);
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    http.verify();
  });

  it('signs in with email and updates MemoryOwnerService.ownerId', async () => {
    service.signInWithEmail('learner@example.com');
    TestBed.tick();

    const req = http.expectOne(API_URLS.email);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ email: 'learner@example.com' });
    req.flush({
      user: { id: 'u-1', email: 'learner@example.com', name: 'learner' },
      token: 'tok',
    });

    await new Promise((r) => setTimeout(r, 0));
    TestBed.tick();

    expect(service.isAuthenticated()).toBe(true);
    expect(service.user()?.email).toBe('learner@example.com');
    expect(owner.ownerId()).toBe('u-1');
    expect(service.lastUsedProvider()).toBe('email');
  });

  it('loads current user and provider status from /api/auth/me', async () => {
    service.ensureLoaded();
    TestBed.tick();

    const req = http.expectOne(API_URLS.me);
    expect(req.request.method).toBe('GET');
    req.flush({
      user: { id: 'u-2', email: 'google@example.com', name: 'Google User' },
      providers: { google: false, email: true },
    });

    await new Promise((r) => setTimeout(r, 0));
    TestBed.tick();

    expect(service.user()?.id).toBe('u-2');
    expect(owner.ownerId()).toBe('u-2');
    expect(service.googleEnabled()).toBe(false);
  });

  it('extracts backend error message and allows retrying the same email', async () => {
    service.signInWithEmail('retry@example.com');
    TestBed.tick();

    const firstReq = http.expectOne(API_URLS.email);
    firstReq.flush(
      { message: 'Temporary auth error' },
      { status: 400, statusText: 'Bad Request' },
    );

    await new Promise((r) => setTimeout(r, 0));
    TestBed.tick();

    expect(service.emailError()).toBe('Temporary auth error');

    service.signInWithEmail('retry@example.com');
    TestBed.tick();

    const secondReq = http.expectOne(API_URLS.email);
    secondReq.flush({
      user: { id: 'u-3', email: 'retry@example.com', name: 'retry' },
      token: 'tok',
    });

    await new Promise((r) => setTimeout(r, 0));
    TestBed.tick();

    expect(service.isAuthenticated()).toBe(true);
    expect(service.user()?.id).toBe('u-3');
  });
});
