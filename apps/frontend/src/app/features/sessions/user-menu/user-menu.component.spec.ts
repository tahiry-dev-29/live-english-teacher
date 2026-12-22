import { describe, it, expect, beforeEach } from 'vitest';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { CookieService } from 'ngx-cookie-service';
import { UserMenuComponent } from './user-menu.component';
import { AuthService } from '@features/auth/services/auth.service';

describe('UserMenuComponent', () => {
  let fixture: ComponentFixture<UserMenuComponent>;
  let auth: AuthService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [UserMenuComponent],
      providers: [
        provideZonelessChangeDetection(),
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        CookieService,
      ],
    });
    auth = TestBed.inject(AuthService);
    fixture = TestBed.createComponent(UserMenuComponent);
    fixture.detectChanges();
  });

  it('renders Google avatar image when avatarUrl is present', () => {
    auth.user.set({
      id: 'u-1',
      name: 'Andriam',
      email: 'andriam@example.com',
      avatarUrl: 'https://lh3.googleusercontent.com/a/avatar.jpg',
    });
    fixture.detectChanges();

    const img: HTMLImageElement | null =
      fixture.nativeElement.querySelector('img');
    expect(img).toBeTruthy();
    expect(img?.src).toContain('googleusercontent.com');
    expect(img?.getAttribute('referrerpolicy')).toBe('no-referrer');
  });

  it('falls back to initial avatar and opens menu with Settings and Sign out', () => {
    auth.user.set({
      id: 'u-2',
      name: 'Alice',
      email: 'alice@example.com',
      avatarUrl: null,
    });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('img')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('A');

    const trigger: HTMLButtonElement =
      fixture.nativeElement.querySelector('button');
    trigger.click();
    fixture.detectChanges();

    const menuText = fixture.nativeElement.textContent;
    expect(menuText).toContain('Settings');
    expect(menuText).toContain('Sign out');
  });
});
