// =============================================================================
// ARCHIVO: backend/src/qr-login/qr-login.service.ts
// FUNCION: Logica de inicio de sesion por QR: crea sesion temporal con token en
// fragmento (#token=), aprueba desde dispositivo autenticado y entrega sesion.
// =============================================================================
import {
  Injectable,
  Optional,
  UnauthorizedException,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { QrLoginRepository } from './qr-login.repository';
import { UsersRepository } from '../users/users.repository';
import { AuthService } from '../auth/auth.service';
import { QrService } from '../qr/qr.service';

@Injectable()
export class QrLoginService {
  constructor(
    private readonly qrLoginRepository: QrLoginRepository,
    private readonly usersRepository: UsersRepository,
    private readonly authService: AuthService,
    @Optional() private readonly qrService: QrService = new QrService(),
  ) {}

  /**
   * URL que codifica el QR. El token va en el fragmento (#token=): el
   * navegador no lo envia al servidor ni lo incluye en logs o Referer.
   */
  private approveUrl(origin: string, id: string, token: string): string {
    return `${origin}/api/qr-login/${id}/approve#token=${token}`;
  }

  async create(origin: string) {
    const session = await this.qrLoginRepository.create();
    return {
      id: session.id,
      status: session.status,
      expiresAt: session.expires_at.toISOString(),
      approveUrl: this.approveUrl(origin, session.id, session.token),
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
      const refreshToken =
        user && typeof this.authService.issueRefreshToken === 'function'
          ? await this.authService.issueRefreshToken(user.id)
          : null;
      return {
        id: session.id,
        status: 'approved' as const,
        expiresAt: session.expires_at.toISOString(),
        user: publicUser,
        token: user ? this.authService.signToken(user) : null,
        refreshToken,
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

  async approveJson(id: string, token: string, authToken: string) {
    const session = await this.approve(id, token, authToken);
    if (!session) {
      throw new ConflictException('Codigo invalido o expirado');
    }
    return {
      ok: true,
      id: session.id,
      status: session.status,
      expiresAt: session.expires_at.toISOString(),
    };
  }

  async getQr(id: string, token: string, origin: string) {
    const session = await this.qrLoginRepository.findById(id);
    if (!session || !token || session.token !== token) {
      throw new NotFoundException('Sesion no encontrada');
    }
    const approveUrl = this.approveUrl(origin, session.id, session.token);
    const [qrDataUrl, svg] = await Promise.all([
      this.qrService.generateDataUrl(approveUrl),
      this.qrService.generateSvg(approveUrl),
    ]);
    return {
      id: session.id,
      status: session.status,
      expiresAt: session.expires_at.toISOString(),
      approveUrl,
      qrDataUrl,
      svg,
    };
  }

  async getQrBuffer(
    id: string,
    token: string,
    origin: string,
  ): Promise<Buffer> {
    const session = await this.qrLoginRepository.findById(id);
    if (!session || !token || session.token !== token) {
      throw new NotFoundException('Sesion no encontrada');
    }
    const approveUrl = this.approveUrl(origin, session.id, session.token);
    return this.qrService.generatePngBuffer(approveUrl);
  }
}
