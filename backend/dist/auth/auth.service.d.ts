import { ConfigService } from '@nestjs/config';
import { UsersRepository } from '../users/users.repository';
import { PasswordResetRepository } from './password-reset.repository';
import { RefreshTokenRepository } from './refresh-token.repository';
import { Usuario, JwtPayload } from '../common/domain.types';
export declare const MAX_INTENTOS_POR_MINUTO = 5;
export declare const VENTANA_RATE_LIMIT_MS: number;
export declare const RESET_TOKEN_TTL_MS: number;
export declare const REFRESH_TOKEN_TTL_MS: number;
export declare class AuthService {
    private readonly usersRepository;
    private readonly passwordResetRepository;
    private readonly configService;
    private readonly refreshTokenRepository?;
    private readonly jwtSecret;
    private readonly jwtExpiresIn;
    private readonly fallosLogin;
    private readonly intentosRecupero;
    constructor(usersRepository: UsersRepository, passwordResetRepository: PasswordResetRepository, configService: ConfigService, refreshTokenRepository?: RefreshTokenRepository | undefined);
    hashRefreshToken(rawToken: string): string;
    issueRefreshToken(usuarioId: string): Promise<string>;
    hashPassword(password: string): Promise<string>;
    comparePassword(password: string, hash: string): Promise<boolean>;
    signToken(user: Usuario): string;
    verifyToken(token: string): JwtPayload;
    private exigirLimite;
    private registrarIntento;
    login(email: string, password: string, ip?: string): Promise<{
        token: string;
        refreshToken: string;
        user: import("../common/domain.types").UsuarioPublico;
    }>;
    register(email: string, password: string, nombre?: string): Promise<{
        token: string;
        refreshToken: string;
        user: import("../common/domain.types").UsuarioPublico;
    }>;
    refresh(rawRefreshToken: string): Promise<{
        token: string;
        refreshToken: string;
        user: import("../common/domain.types").UsuarioPublico;
    }>;
    logout(rawRefreshToken?: string, userId?: string): Promise<{
        ok: boolean;
    }>;
    forgotPassword(email: string, ip?: string): Promise<{
        ok: boolean;
    }>;
    resetPassword(token: string, password: string, ip?: string): Promise<{
        ok: boolean;
    }>;
    getGoogleConfig(): {
        enabled: boolean;
        clientId: string | null;
        redirectEnabled: boolean;
    };
    buildGoogleAuthUrl(redirectUri: string): string;
    loginWithGoogleCode(code: string, redirectUri: string): Promise<{
        token: string;
        refreshToken: string;
        user: import("../common/domain.types").UsuarioPublico;
    }>;
    loginWithGoogleToken(params: {
        credential?: string;
        accessToken?: string;
    }): Promise<{
        token: string;
        refreshToken: string;
        user: import("../common/domain.types").UsuarioPublico;
    }>;
    loginOrCreateGoogleUser(profile: {
        email: string;
        name?: string;
    }): Promise<{
        token: string;
        refreshToken: string;
        user: import("../common/domain.types").UsuarioPublico;
    }>;
}
