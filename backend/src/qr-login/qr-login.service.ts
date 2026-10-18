import {
  Injectable,
  UnauthorizedException,
  NotFoundException,
} from '@nestjs/common';
import { QrLoginRepository } from './qr-login.repository';
import { UsersRepository } from '../users/users.repository';
import { AuthService } from '../auth/auth.service';

@Injectable()
export class QrLoginService {
  constructor(
    private readonly qrLoginRepository: QrLoginRepository,
    private readonly usersRepository: UsersRepository,
    private readonly authService: AuthService,
  ) {}

  async create(origin: string) {
    const session = await this.qrLoginRepository.create();
    return {
      id: session.id,
      status: session.status,
      expiresAt: session.expires_at.toISOString(),
      approveUrl: `${origin}/api/qr-login/${session.id}/approve?token=${session.token}`,
    };
  }

  async getStatus(id: string, token: string) {
    const session = await this.qrLoginRepository.findById(id);
    // El token del QR es obligatorio: sin el, la sesion no existe (evita que
    // quien conozca solo el id pueda obtener un JWT del usuario aprobador).
    if (!session || !token || session.token !== token) {
      throw new NotFoundException('Sesion no encontrada');
    }
    // RF-06: al aprobarse, la PC recibe user + JWT una sola vez. Consumir la
    // sesion es atomico: solo una poll obtiene el token.
    if (session.status === 'approved') {
      const consumida = await this.qrLoginRepository.consumeApproved(id, token);
      if (!consumida) {
        return {
          id: session.id,
          status: 'expired' as const,
          expiresAt: session.expires_at.toISOString(),
          user: null,
          token: null,
        };
      }
      const user = consumida.usuario_id
        ? await this.usersRepository.findById(consumida.usuario_id)
        : null;
      const publicUser = user
        ? { id: user.id, email: user.email, name: user.nombre, rol: user.rol }
        : null;
      return {
        id: session.id,
        status: 'approved' as const,
        expiresAt: session.expires_at.toISOString(),
        user: publicUser,
        token: user ? this.authService.signToken(user) : null,
      };
    }
    return {
      id: session.id,
      status: session.status,
      expiresAt: session.expires_at.toISOString(),
      user: null,
      token: null,
    };
  }

  async approve(id: string, token: string, authToken: string) {
    if (!authToken) {
      throw new UnauthorizedException('Se requiere autenticacion movil');
    }
    let payload;
    try {
      payload = this.authService.verifyToken(authToken);
    } catch {
      throw new UnauthorizedException('Token de autenticacion invalido');
    }
    const user = await this.usersRepository.findById(payload.sub);
    if (!user) {
      throw new NotFoundException('Usuario no encontrado');
    }
    return this.qrLoginRepository.approve(id, token, user.id);
  }
}
