import { Request, Response } from 'express';
import { QrLoginService } from './qr-login.service';
export declare class QrLoginController {
    private readonly qrLoginService;
    constructor(qrLoginService: QrLoginService);
    create(req: Request): Promise<{
        id: string;
        status: import("../common/domain.types").SesionQrStatus;
        expiresAt: string;
        approveUrl: string;
    }>;
    getStatus(id: string, token?: string): Promise<{
        id: string;
        status: "approved";
        expiresAt: string;
        user: {
            id: string;
            email: string;
            name: string;
            rol: import("../common/domain.types").Rol;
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
    getQr(id: string, token: string | undefined, format: string | undefined, req: Request, res: Response): Promise<{
        id: string;
        status: import("../common/domain.types").SesionQrStatus;
        expiresAt: string;
        approveUrl: string;
        qrDataUrl: string;
        svg: string;
    } | undefined>;
    approve(id: string, token: string, authToken: string, res: Response): Promise<void>;
    approvePost(id: string, queryToken: string | undefined, queryAuthToken: string | undefined, body: {
        token?: string;
        auth_token?: string;
    } | undefined, req: Request): Promise<{
        ok: boolean;
        id: string;
        status: import("../common/domain.types").SesionQrStatus;
        expiresAt: string;
    }>;
}
