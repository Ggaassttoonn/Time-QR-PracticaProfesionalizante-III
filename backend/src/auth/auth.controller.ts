// =============================================================================
// ARCHIVO: backend/src/auth/auth.controller.ts
// FUNCION: Controlador HTTP de autenticacion (rutas bajo /api/auth/*).
// Expone login, registro, refresh token, perfil (/me), logout, recupero de clave
// y el flujo de inicio de sesion con Google OAuth 2.0 (popup y callback).
// =============================================================================
import {
  Controller,
  Post,
  Get,
  Body,
  Query,
  Req,
  Res,
  UseGuards,
  HttpCode,
  Ip,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { opcionesCookieSesion } from '../common/helpers/cookie.helper';
import { AuthService, REFRESH_TOKEN_TTL_MS } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { GoogleLoginDto } from './dto/google-login.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Usuario } from '../common/domain.types';
import { toPublicUser } from '../common/helpers/user.helper';
import {
  getOAuthOrigin,
  getRequestOrigin,
  isLocalOrigin,
} from '../common/helpers/public-origin.helper';

function extractRefreshToken(req: Request, bodyToken?: string): string {
  if (typeof bodyToken === 'string' && bodyToken.trim()) {
    return bodyToken.trim();
  }
  const cookies = (req as unknown as { cookies?: Record<string, unknown> })
    .cookies;
  const cookieVal = cookies?.refresh_token;
  return typeof cookieVal === 'string' ? cookieVal.trim() : '';
}

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @HttpCode(200)
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: Response,
    @Ip() ip: string,
  ) {
    const { token, refreshToken, user } = await this.authService.login(
      dto.email.trim().toLowerCase(),
      dto.password,
      ip,
    );
    res.cookie('token', token, opcionesCookieSesion(res, 60 * 60 * 1000));
    res.cookie(
      'refresh_token',
      refreshToken,
      opcionesCookieSesion(res, REFRESH_TOKEN_TTL_MS),
    );
    return { user };
  }

  @Post('register')
  async register(
    @Body() dto: RegisterDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { token, refreshToken, user } = await this.authService.register(
      dto.email.trim().toLowerCase(),
      dto.password,
      dto.nombre?.trim(),
    );
    res.cookie('token', token, opcionesCookieSesion(res, 60 * 60 * 1000));
    res.cookie(
      'refresh_token',
      refreshToken,
      opcionesCookieSesion(res, REFRESH_TOKEN_TTL_MS),
    );
    res.status(201);
    return { user };
  }

  @Post('refresh')
  @HttpCode(200)
  async refresh(
    @Body('refreshToken') bodyRefreshToken: string | undefined,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const rawRefreshToken = extractRefreshToken(req, bodyRefreshToken);
    const { token, refreshToken, user } =
      await this.authService.refresh(rawRefreshToken);
    res.cookie('token', token, opcionesCookieSesion(res, 60 * 60 * 1000));
    res.cookie(
      'refresh_token',
      refreshToken,
      opcionesCookieSesion(res, REFRESH_TOKEN_TTL_MS),
    );
    return { user };
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@CurrentUser() user: Usuario) {
    return { user: toPublicUser(user) };
  }

  @Post('logout')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  async logout(
    @CurrentUser() user: Usuario,
    @Body('refreshToken') bodyRefreshToken: string | undefined,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const rawRefreshToken = extractRefreshToken(req, bodyRefreshToken);
    await this.authService.logout(rawRefreshToken, user?.id);
    res.clearCookie('token', { path: '/' });
    res.clearCookie('refresh_token', { path: '/' });
    return { ok: true };
  }

  @Post('forgot-password')
  @HttpCode(200)
  async forgotPassword(@Body() dto: ForgotPasswordDto, @Ip() ip: string) {
    return this.authService.forgotPassword(dto.email.trim().toLowerCase(), ip);
  }

  @Post('reset-password')
  @HttpCode(200)
  async resetPassword(@Body() dto: ResetPasswordDto, @Ip() ip: string) {
    return this.authService.resetPassword(dto.token, dto.password, ip);
  }

  @Get('google/config')
  googleConfig() {
    return this.authService.getGoogleConfig();
  }

  @Post('google')
  @HttpCode(200)
  async loginWithGoogle(
    @Body() dto: GoogleLoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { token, refreshToken, user } =
      await this.authService.loginWithGoogleToken({
        credential: dto.credential,
        accessToken: dto.accessToken,
      });
    res.cookie('token', token, opcionesCookieSesion(res, 60 * 60 * 1000));
    res.cookie(
      'refresh_token',
      refreshToken,
      opcionesCookieSesion(res, REFRESH_TOKEN_TTL_MS),
    );
    return { user };
  }

  @Get('google')
  googleRedirect(@Req() req: Request, @Res() res: Response) {
    const origin = getOAuthOrigin(req);
    // Google solo admite HTTP en localhost. Si la app se abre por HTTP en una
    // IP/dominio, el navegador terminaria en una URL que Google rechaza o que
    // no escucha (ERR_CONNECTION_REFUSED): avisamos en la propia app.
    if (origin && !isLocalOrigin(origin) && !origin.startsWith('https://')) {
      const msg =
        'Google requiere HTTPS fuera de localhost. Configura PUBLIC_BASE_URL/FRONTEND_URL con la URL publica HTTPS de la app.';
      // Volvemos al host que el navegador realmente esta usando (no al origen
      // mal configurado) para que el mensaje se pueda ver.
      const back = getRequestOrigin(req) || origin;
      res.redirect(`${back}/?google_error=${encodeURIComponent(msg)}`);
      return;
    }
    const redirectUri =
      (process.env.GOOGLE_CALLBACK_URL || '').trim() ||
      `${origin}/api/auth/google/callback`;
    try {
      const url = this.authService.buildGoogleAuthUrl(redirectUri);
      res.redirect(url);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Inicio de sesion con Google no disponible';
      res.redirect(`${origin || ''}/?google_error=${encodeURIComponent(msg)}`);
    }
  }

  @Get('google/callback')
  async googleCallback(
    @Query('code') code: string | undefined,
    @Query('error') googleError: string | undefined,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const origin = getOAuthOrigin(req);
    const redirectUri =
      (process.env.GOOGLE_CALLBACK_URL || '').trim() ||
      `${origin}/api/auth/google/callback`;

    if (googleError || !code) {
      const msg =
        googleError === 'access_denied'
          ? 'Inicio de sesion con Google cancelado'
          : 'No se recibio autorizacion de Google';
      res.redirect(`${origin || ''}/?google_error=${encodeURIComponent(msg)}`);
      return;
    }

    try {
      const { token, refreshToken } =
        await this.authService.loginWithGoogleCode(code, redirectUri);
      res.cookie('token', token, opcionesCookieSesion(res, 60 * 60 * 1000));
      res.cookie(
        'refresh_token',
        refreshToken,
        opcionesCookieSesion(res, REFRESH_TOKEN_TTL_MS),
      );
      res.redirect(`${origin || ''}/dashboard`);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Error al iniciar sesion con Google';
      res.redirect(`${origin || ''}/?google_error=${encodeURIComponent(msg)}`);
    }
  }
}
