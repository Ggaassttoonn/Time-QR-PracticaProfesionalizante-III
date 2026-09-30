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

  async getStatus(id: string) {
    const session = await this.qrLoginRepository.findById(id);
    if (!session) {
      throw new NotFoundException('Sesion no encontrada');
    }
    const user = session.usuario_id
      ? await this.usersRepository.findById(session.usuario_id)
      : null;
    return {
      id: session.id,
      status: session.status,
      expiresAt: session.expires_at.toISOString(),
      user: user
        ? { id: user.id, email: user.email, name: user.nombre, rol: user.rol }
        : null,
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
