import {
  Body,
  Controller,
  Get,
  Headers,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import { AuthService } from './auth.service';
import { extractTokenFromRequest } from './auth-token.util';

const COOKIE_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Get('me')
  async me(
    @Headers('authorization') authHeader?: string,
    @Headers('cookie') cookieHeader?: string,
  ) {
    const token = extractTokenFromRequest(authHeader, cookieHeader);
    const user = await this.auth.getUserFromToken(token);
    return {
      user,
      providers: {
        google: this.auth.getGoogleAuthUrl() !== null,
        email: true,
      },
    };
  }

  @Post('email')
  async emailSignIn(
    @Body() body: { email?: string },
    @Res({ passthrough: true }) res: Response,
  ) {
    const session = await this.auth.signInWithEmail(body?.email ?? '');
    this.setSessionCookie(res, session.token);
    return session;
  }

  @Get('google')
  googleStart(@Res() res: Response) {
    const url = this.auth.getGoogleAuthUrl();
    if (!url) {
      res.redirect(
        `${this.auth.getFrontendUrl()}/login?error=google_not_configured`,
      );
      return;
    }
    res.redirect(url);
  }

  @Get('google/callback')
  async googleCallback(
    @Query('code') code: string | undefined,
    @Query('error') oauthError: string | undefined,
    @Res() res: Response,
  ) {
    const frontend = this.auth.getFrontendUrl();
    if (oauthError || !code) {
      res.redirect(`${frontend}/login?error=google_oauth_failed`);
      return;
    }
    try {
      const session = await this.auth.handleGoogleCallback(code);
      this.setSessionCookie(res, session.token);
      res.redirect(`${frontend}/login?auth=success`);
    } catch {
      res.redirect(`${frontend}/login?error=google_oauth_failed`);
    }
  }

  @Post('logout')
  logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie('auth_token', { path: '/' });
    return { ok: true };
  }

  private setSessionCookie(res: Response, token: string): void {
    res.cookie('auth_token', token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: COOKIE_MAX_AGE_MS,
    });
  }
}
