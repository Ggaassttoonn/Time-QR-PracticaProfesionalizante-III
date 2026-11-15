import { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { GoogleLoginDto } from './dto/google-login.dto';
import { Usuario } from '../common/domain.types';
export declare class AuthController {
    private readonly authService;
    constructor(authService: AuthService);
    login(dto: LoginDto, res: Response, ip: string): Promise<{
        token: string;
        refreshToken: string;
        user: import("../common/domain.types").UsuarioPublico;
    }>;
    register(dto: RegisterDto, res: Response): Promise<{
        token: string;
        refreshToken: string;
        user: import("../common/domain.types").UsuarioPublico;
    }>;
    refresh(bodyRefreshToken: string | undefined, req: Request, res: Response): Promise<{
        token: string;
        refreshToken: string;
        user: import("../common/domain.types").UsuarioPublico;
    }>;
    me(user: Usuario): {
        user: import("../common/domain.types").UsuarioPublico;
    };
    logout(user: Usuario, bodyRefreshToken: string | undefined, req: Request, res: Response): Promise<{
        ok: boolean;
    }>;
    forgotPassword(dto: ForgotPasswordDto, ip: string): Promise<{
        ok: boolean;
    }>;
    resetPassword(dto: ResetPasswordDto, ip: string): Promise<{
        ok: boolean;
    }>;
    googleConfig(): {
        enabled: boolean;
        clientId: string | null;
        redirectEnabled: boolean;
    };
    loginWithGoogle(dto: GoogleLoginDto, res: Response): Promise<{
        token: string;
        refreshToken: string;
        user: import("../common/domain.types").UsuarioPublico;
    }>;
    googleRedirect(req: Request, res: Response): void;
    googleCallback(code: string | undefined, googleError: string | undefined, req: Request, res: Response): Promise<void>;
}
