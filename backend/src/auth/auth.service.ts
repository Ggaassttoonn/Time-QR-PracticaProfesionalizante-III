// =============================================================================
// ARCHIVO: backend/src/auth/auth.service.ts
// FUNCION: Logica de negocio de autenticacion y seguridad.
// Maneja hash de contrasenas (bcrypt), firma/verificacion de JWT, refresh tokens,
// limite de intentos por minuto (rate limit), recupero de clave y validacion Google.
// =============================================================================
import {
  Injectable,
  Optional,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import * as jwt from 'jsonwebtoken';
import { createHash, randomBytes } from 'node:crypto';
import { SignOptions } from 'jsonwebtoken';
import { UsersRepository } from '../users/users.repository';
import { PasswordResetRepository } from './password-reset.repository';
import { RefreshTokenRepository } from './refresh-token.repository';
import { Usuario, JwtPayload } from '../common/domain.types';
import { toPublicUser } from '../common/helpers/user.helper';

type VentanaIntentos = { count: number; inicio: number };

/** RNF-03: maximo 5 intentos por minuto por email/IP. */
export const MAX_INTENTOS_POR_MINUTO = 5;
export const VENTANA_RATE_LIMIT_MS = 60 * 1000;
/** RF-05: vigencia del token de recuperacion. */
export const RESET_TOKEN_TTL_MS = 30 * 60 * 1000;
/** Vigencia del refresh token (7 dias). */
export const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

@Injectable()
export class AuthService {
  private readonly jwtSecret: string;
  private readonly jwtExpiresIn: string;
  /** Fallos de login por "ip|email". Se limpian al lograr un login. */
  private readonly fallosLogin = new Map<string, VentanaIntentos>();
  /** Intentos de recupero por IP (forgot) o fallos de reset por IP. */
  private readonly intentosRecupero = new Map<string, VentanaIntentos>();

  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly passwordResetRepository: PasswordResetRepository,
    private readonly configService: ConfigService,
    @Optional()
    private readonly refreshTokenRepository?: RefreshTokenRepository,
  ) {
    this.jwtSecret = this.configService.getOrThrow<string>('JWT_SECRET');
    this.jwtExpiresIn = this.configService.get<string>('JWT_EXPIRES_IN', '15m');
  }

  hashRefreshToken(rawToken: string): string {
    return createHash('sha256').update(rawToken).digest('hex');
  }

  async issueRefreshToken(usuarioId: string): Promise<string> {
    const rawToken = randomBytes(48).toString('hex');
    if (this.refreshTokenRepository) {
      const tokenHash = this.hashRefreshToken(rawToken);
      const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_MS);
      await this.refreshTokenRepository.create(usuarioId, tokenHash, expiresAt);
    }
    return rawToken;
  }

  /** bcrypt sincrono bloquea el event loop decenas de ms; se usa la version async. */
  async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, 10);
  }

  async comparePassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  signToken(user: Usuario): string {
    const options: SignOptions = {
      expiresIn: this.jwtExpiresIn as SignOptions['expiresIn'],
    };
    return jwt.sign(
      { sub: user.id, email: user.email, rol: user.rol },
      this.jwtSecret,
      options,
    );
  }

  verifyToken(token: string): JwtPayload {
    return jwt.verify(token, this.jwtSecret) as JwtPayload;
  }

  private exigirLimite(
    mapa: Map<string, VentanaIntentos>,
    clave: string,
  ): void {
    const ahora = Date.now();
    const registro = mapa.get(clave);
    if (!registro) return;
    if (ahora - registro.inicio > VENTANA_RATE_LIMIT_MS) {
      mapa.delete(clave);
      return;
    }
    if (registro.count >= MAX_INTENTOS_POR_MINUTO) {
      throw new HttpException(
        'Demasiados intentos, intente nuevamente en un minuto',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  private registrarIntento(
    mapa: Map<string, VentanaIntentos>,
    clave: string,
  ): void {
    const ahora = Date.now();
    const registro = mapa.get(clave);
    if (!registro || ahora - registro.inicio > VENTANA_RATE_LIMIT_MS) {
      mapa.set(clave, { count: 1, inicio: ahora });
      return;
    }
    registro.count += 1;
  }

  async login(email: string, password: string, ip = 'desconocida') {
    const clave = `${ip}|${email.toLowerCase()}`;
    this.exigirLimite(this.fallosLogin, clave);
    const user = await this.usersRepository.findByEmail(email);
    // Chequeo explicito de baja logica: un usuario desactivado no entra,
    // aunque el repositorio ya filtre por activo (defensa en profundidad).
    if (
      !user ||
      !(typeof user.estaActivo === 'function'
        ? user.estaActivo()
        : user.activo !== false) ||
      !(await this.comparePassword(password, user.password_hash))
    ) {
      this.registrarIntento(this.fallosLogin, clave);
      throw new UnauthorizedException('Credenciales invalidas');
    }
    this.fallosLogin.delete(clave);
    const token = this.signToken(user);
    const refreshToken = await this.issueRefreshToken(user.id);
    return { token, refreshToken, user: toPublicUser(user) };
  }

  async register(email: string, password: string, nombre?: string) {
    const existing = await this.usersRepository.findByEmail(email);
    if (existing) {
      throw new ConflictException('El email ya esta registrado');
    }
    const user = await this.usersRepository.create(
      email,
      await this.hashPassword(password),
      nombre || email.split('@')[0],
      'participant',
    );
    const token = this.signToken(user);
    const refreshToken = await this.issueRefreshToken(user.id);
    return { token, refreshToken, user: toPublicUser(user) };
  }

  async refresh(rawRefreshToken: string) {
    const trimmed = rawRefreshToken?.trim();
    if (!trimmed || !this.refreshTokenRepository) {
      throw new UnauthorizedException('Refresh token invalido o expirado');
    }
    const tokenHash = this.hashRefreshToken(trimmed);
    const registro = await this.refreshTokenRepository.findByHash(tokenHash);
    if (!registro || !registro.estaVigente()) {
      throw new UnauthorizedException('Refresh token invalido o expirado');
    }

    const user = await this.usersRepository.findById(registro.usuario_id);
    if (
      !user ||
      !(typeof user.estaActivo === 'function'
        ? user.estaActivo()
        : user.activo !== false)
    ) {
      await this.refreshTokenRepository.revokeByHash(tokenHash);
      throw new UnauthorizedException('Refresh token invalido o expirado');
    }

    // Rotacion de refresh token: revoca el actual y emite uno nuevo
    await this.refreshTokenRepository.revokeByHash(tokenHash);
    const token = this.signToken(user);
    const refreshToken = await this.issueRefreshToken(user.id);
    return { token, refreshToken, user: toPublicUser(user) };
  }

  async logout(rawRefreshToken?: string, userId?: string) {
    if (this.refreshTokenRepository) {
      const trimmed = rawRefreshToken?.trim();
      if (trimmed) {
        await this.refreshTokenRepository.revokeByHash(
          this.hashRefreshToken(trimmed),
        );
      }
      if (userId) {
        await this.refreshTokenRepository.revokeAllForUser(userId);
      }
    }
    return { ok: true };
  }

  /**
   * RF-05: genera un token de un solo uso con vencimiento.
   * Respuesta uniforme exista o no la cuenta (no enumerar emails).
   */
  async forgotPassword(email: string, ip = 'desconocida') {
    const clave = `forgot|${ip}`;
    this.exigirLimite(this.intentosRecupero, clave);
    this.registrarIntento(this.intentosRecupero, clave);

    const user = await this.usersRepository.findByEmail(email);
    if (user && user.activo !== false) {
      await this.passwordResetRepository.invalidateForUser(user.id);
      const token = randomBytes(32).toString('hex');
      await this.passwordResetRepository.create(
        user.id,
        token,
        new Date(Date.now() + RESET_TOKEN_TTL_MS),
      );
    }
    return { ok: true };
  }

  /** RF-05: canjea un token valido por una nueva contrasena (un solo uso). */
  async resetPassword(token: string, password: string, ip = 'desconocida') {
    const clave = `reset|${ip}`;
    this.exigirLimite(this.intentosRecupero, clave);

    const registro = await this.passwordResetRepository.findByToken(token);
    if (!registro || !registro.puedeUsarse()) {
      this.registrarIntento(this.intentosRecupero, clave);
      throw new BadRequestException('Token invalido o expirado');
    }
    const user = await this.usersRepository.findById(registro.usuario_id);
    if (!user || user.activo === false) {
      this.registrarIntento(this.intentosRecupero, clave);
      throw new BadRequestException('Token invalido o expirado');
    }
    await this.usersRepository.updatePassword(
      user.id,
      await this.hashPassword(password),
    );
    await this.passwordResetRepository.markUsed(token);
    if (this.refreshTokenRepository) {
      await this.refreshTokenRepository.revokeAllForUser(user.id);
    }
    this.intentosRecupero.delete(clave);
    return { ok: true };
  }

  getGoogleConfig() {
    const clientId = (
      this.configService.get<string>('GOOGLE_CLIENT_ID') ||
      this.configService.get<string>('VITE_GOOGLE_CLIENT_ID') ||
      ''
    ).trim();
    const clientSecret = (
      this.configService.get<string>('GOOGLE_CLIENT_SECRET') || ''
    ).trim();

    return {
      enabled: Boolean(clientId),
      clientId: clientId || null,
      redirectEnabled: Boolean(clientId && clientSecret),
    };
  }

  buildGoogleAuthUrl(redirectUri: string): string {
    const { clientId } = this.getGoogleConfig();
    if (!clientId) {
      throw new BadRequestException(
        'Inicio de sesion con Google no configurado (falta GOOGLE_CLIENT_ID)',
      );
    }
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      access_type: 'online',
      prompt: 'select_account',
    });
    return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  }

  async loginWithGoogleCode(code: string, redirectUri: string) {
    const { clientId } = this.getGoogleConfig();
    const clientSecret = (
      this.configService.get<string>('GOOGLE_CLIENT_SECRET') || ''
    ).trim();

    if (!clientId || !clientSecret) {
      throw new BadRequestException(
        'Falta configurar GOOGLE_CLIENT_ID o GOOGLE_CLIENT_SECRET en el servidor',
      );
    }

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }).toString(),
    });

    if (!tokenRes.ok) {
      throw new UnauthorizedException(
        'No se pudo validar el codigo de autorizacion con Google',
      );
    }

    const tokenData = (await tokenRes.json()) as {
      id_token?: string;
      access_token?: string;
    };

    return this.loginWithGoogleToken({
      credential: tokenData.id_token,
      accessToken: tokenData.access_token,
    });
  }

  async loginWithGoogleToken(params: {
    credential?: string;
    accessToken?: string;
  }) {
    const credential = params.credential?.trim();
    const accessToken = params.accessToken?.trim();

    if (!credential && !accessToken) {
      throw new BadRequestException(
        'Se requiere credential o accessToken de Google',
      );
    }

    const { clientId } = this.getGoogleConfig();
    let email = '';
    let name = '';

    if (credential) {
      const res = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`,
      );
      if (!res.ok) {
        throw new UnauthorizedException('Token de Google invalido o expirado');
      }
      const payload = (await res.json()) as {
        aud?: string;
        email?: string;
        email_verified?: string | boolean;
        name?: string;
        given_name?: string;
      };
      if (clientId && payload.aud !== clientId) {
        throw new UnauthorizedException(
          'El token de Google no corresponde a esta aplicacion',
        );
      }
      if (
        !payload.email ||
        (payload.email_verified !== true && payload.email_verified !== 'true')
      ) {
        throw new UnauthorizedException(
          'La cuenta de Google no tiene un email verificado',
        );
      }
      email = payload.email.trim().toLowerCase();
      name = (payload.name || payload.given_name || '').trim();
    } else if (accessToken) {
      if (clientId) {
        const tokenInfoRes = await fetch(
          `https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(accessToken)}`,
        );
        if (!tokenInfoRes.ok) {
          throw new UnauthorizedException(
            'Access token de Google invalido o expirado',
          );
        }
        const tokenInfo = (await tokenInfoRes.json()) as {
          aud?: string;
          azp?: string;
        };
        if (
          tokenInfo.aud &&
          tokenInfo.aud !== clientId &&
          tokenInfo.azp !== clientId
        ) {
          throw new UnauthorizedException(
            'El token de Google no corresponde a esta aplicacion',
          );
        }
      }

      const userInfoRes = await fetch(
        'https://www.googleapis.com/oauth2/v3/userinfo',
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        },
      );
      if (!userInfoRes.ok) {
        throw new UnauthorizedException(
          'No se pudo obtener el perfil de Google',
        );
      }
      const profile = (await userInfoRes.json()) as {
        email?: string;
        email_verified?: boolean | string;
        name?: string;
        given_name?: string;
      };
      if (
        !profile.email ||
        (profile.email_verified !== true && profile.email_verified !== 'true')
      ) {
        throw new UnauthorizedException(
          'La cuenta de Google no tiene un email verificado',
        );
      }
      email = profile.email.trim().toLowerCase();
      name = (profile.name || profile.given_name || '').trim();
    }

    return this.loginOrCreateGoogleUser({ email, name });
  }

  async loginOrCreateGoogleUser(profile: { email: string; name?: string }) {
    const email = profile.email.trim().toLowerCase();
    const existing = this.usersRepository.findByEmailIncludingInactive
      ? await this.usersRepository.findByEmailIncludingInactive(email)
      : await this.usersRepository.findByEmail(email);

    if (existing) {
      if (existing.activo === false) {
        throw new UnauthorizedException('La cuenta se encuentra desactivada');
      }
      const token = this.signToken(existing);
      const refreshToken = await this.issueRefreshToken(existing.id);
      return { token, refreshToken, user: toPublicUser(existing) };
    }

    const randomPasswordHash = await this.hashPassword(
      randomBytes(32).toString('hex'),
    );
    const displayName = profile.name?.trim() || email.split('@')[0];
    const created = await this.usersRepository.create(
      email,
      randomPasswordHash,
      displayName,
      'participant',
    );
    const token = this.signToken(created);
    const refreshToken = await this.issueRefreshToken(created.id);
    return { token, refreshToken, user: toPublicUser(created) };
  }
}
