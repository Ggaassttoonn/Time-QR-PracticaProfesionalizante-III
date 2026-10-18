import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcryptjs';
import * as jwt from 'jsonwebtoken';
import { randomBytes } from 'node:crypto';
import { SignOptions } from 'jsonwebtoken';
import { UsersRepository } from '../users/users.repository';
import { PasswordResetRepository } from './password-reset.repository';
import { Usuario, JwtPayload } from '../common/domain.types';
import { toPublicUser } from '../common/helpers/user.helper';

type VentanaIntentos = { count: number; inicio: number };

/** RNF-03: maximo 5 intentos por minuto por email/IP. */
export const MAX_INTENTOS_POR_MINUTO = 5;
export const VENTANA_RATE_LIMIT_MS = 60 * 1000;
/** RF-05: vigencia del token de recuperacion. */
export const RESET_TOKEN_TTL_MS = 30 * 60 * 1000;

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
  ) {
    this.jwtSecret = this.configService.getOrThrow<string>('JWT_SECRET');
    this.jwtExpiresIn = this.configService.get<string>('JWT_EXPIRES_IN', '60m');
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
      user.activo === false ||
      !(await this.comparePassword(password, user.password_hash))
    ) {
      this.registrarIntento(this.fallosLogin, clave);
      throw new UnauthorizedException('Credenciales invalidas');
    }
    this.fallosLogin.delete(clave);
    const token = this.signToken(user);
    return { token, user: toPublicUser(user) };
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
    return { token, user: toPublicUser(user) };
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
    if (
      !registro ||
      registro.usado ||
      new Date(registro.expires_at).getTime() <= Date.now()
    ) {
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
    this.intentosRecupero.delete(clave);
    return { ok: true };
  }
}
