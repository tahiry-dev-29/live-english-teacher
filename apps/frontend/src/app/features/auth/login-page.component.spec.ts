import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { provideRouter, Router } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { CookieService } from 'ngx-cookie-service';
import { API_URLS } from '@shared/constants/api-config';
import { LoginPageComponent } from './login-page.component';

describe('LoginPageComponent', () => {
  let fixture: ComponentFixture<LoginPageComponent>;
  let http: HttpTestingController;
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [LoginPageComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([
          { path: 'chat', component: LoginPageComponent },
          { path: 'home', component: LoginPageComponent },
        ]),
        provideHttpClient(),
        provideHttpClientTesting(),
        CookieService,
      ],
    });
    fixture = TestBed.createComponent(LoginPageComponent);
    http = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    fixture.detectChanges();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
  });

  it('renders login dialog with adaptive logo, Google, and Email options', async () => {
    TestBed.tick();
    http.expectOne(API_URLS.me).flush({
      user: null,
      providers: { google: true, email: true },
    });

    await new Promise((r) => setTimeout(r, 0));
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent;
    expect(text).toContain('Live Teacher');
    expect(text).toContain('Sign in to Live Teacher');
    expect(text).toContain('Continue with Google');
    expect(text).toContain('Continue with email');

    const logo: HTMLImageElement | null = fixture.nativeElement.querySelector(
      'img[alt="Live Teacher"]',
    );
    expect(logo?.getAttribute('src')).toContain('apple-touch-icon.png');
  });

  it('disables Google button when provider is not configured', async () => {
    TestBed.tick();
    http.expectOne(API_URLS.me).flush({
      user: null,
      providers: { google: false, email: true },
    });
    http.match(() => true).forEach((req) => req.flush({}));

    await new Promise((r) => setTimeout(r, 0));
    fixture.detectChanges();

    const buttons: HTMLButtonElement[] = Array.from(
      fixture.nativeElement.querySelectorAll('button'),
    );
    const googleBtn = buttons.find((b) =>
      b.textContent?.includes('Google sign-in unavailable'),
    );
    expect(googleBtn).toBeDefined();
    expect(googleBtn?.disabled).toBe(true);
  });

  it('enables email submit only for valid email addresses and navigates on sign-in', async () => {
    const navigateSpy = vi.spyOn(router, 'navigateByUrl');
    TestBed.tick();
    http.match(() => true).forEach((req) => req.flush({ user: null }));

    const input: HTMLInputElement = fixture.nativeElement.querySelector(
      'input[type="email"]',
    );
    const buttons: HTMLButtonElement[] = Array.from(
      fixture.nativeElement.querySelectorAll('button'),
    );
    const emailBtn = buttons.find((b) =>
      b.textContent?.includes('Continue with email'),
    );
    expect(emailBtn?.disabled).toBe(true);

    input.value = 'student@example.com';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(emailBtn?.disabled).toBe(false);

    emailBtn?.click();
    TestBed.tick();

    const postReq = http.expectOne(API_URLS.email);
    expect(postReq.request.method).toBe('POST');
    postReq.flush({
      user: { id: 'u-1', email: 'student@example.com', name: 'student' },
      token: 'tok',
    });

    await new Promise((r) => setTimeout(r, 0));
    fixture.detectChanges();
    TestBed.tick();

    expect(navigateSpy).toHaveBeenCalledWith('/chat');
  });
});
