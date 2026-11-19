import { QrLoginRepository } from './qr-login.repository';
import { UsersRepository } from '../users/users.repository';
import { AuthService } from '../auth/auth.service';
import { QrService } from '../qr/qr.service';
export declare class QrLoginService {
    private readonly qrLoginRepository;
    private readonly usersRepository;
    private readonly authService;
    private readonly qrService;
    constructor(qrLoginRepository: QrLoginRepository, usersRepository: UsersRepository, authService: AuthService, qrService?: QrService);
    private approveUrl;
    create(origin: string): Promise<{
        id: string;
        status: import("../database/entities").SesionQrStatus;
        expiresAt: string;
        approveUrl: string;
    }>;
    getStatus(id: string, token: string): Promise<{
        id: string;
        status: "approved";
        expiresAt: string;
        user: {
            id: string;
            email: string;
            name: string;
            rol: import("../database/entities").Rol;
        } | null;
        token: string | null;
        refreshToken: string | null;
    } | {
        id: string;
        status: "pending" | "expired";
        expiresAt: string;
        user: null;
        token: null;
        refreshToken?: undefined;
    }>;
    approve(id: string, token: string, authToken: string): Promise<import("../database/entities").SesionQrEntity | null>;
    approveJson(id: string, token: string, authToken: string): Promise<{
        ok: boolean;
        id: string;
        status: import("../database/entities").SesionQrStatus;
        expiresAt: string;
    }>;
    getQr(id: string, token: string, origin: string): Promise<{
        id: string;
        status: import("../database/entities").SesionQrStatus;
        expiresAt: string;
        approveUrl: string;
        qrDataUrl: string;
        svg: string;
    }>;
    getQrBuffer(id: string, token: string, origin: string): Promise<Buffer>;
}
