import { Request, Response } from 'express';
import { QrLoginService } from './qr-login.service';
export declare class QrLoginController {
    private readonly qrLoginService;
    constructor(qrLoginService: QrLoginService);
    create(req: Request): Promise<{
        id: string;
        status: import("../database/entities").SesionQrStatus;
        expiresAt: string;
        approveUrl: string;
    }>;
    getStatus(id: string, res: Response, token?: string): Promise<{
        id: string;
        status: "pending" | "approved" | "expired";
        expiresAt: string;
        user: {
            id: string;
            email: string;
            name: string;
            rol: import("../database/entities").Rol;
        } | null;
    }>;
    getQr(id: string, token: string | undefined, format: string | undefined, req: Request, res: Response): Promise<{
        id: string;
        status: import("../database/entities").SesionQrStatus;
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
        status: import("../database/entities").SesionQrStatus;
        expiresAt: string;
    }>;
}
