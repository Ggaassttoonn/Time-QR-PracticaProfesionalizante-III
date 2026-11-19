import {
  Controller,
  Get,
  Post,
  Param,
  Query,
  Headers,
  Body,
  Req,
  Res,
  ParseUUIDPipe,
  HttpCode,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { getPublicOrigin } from '../common/helpers/public-origin.helper';
import { REFRESH_TOKEN_TTL_MS } from '../auth/auth.service';
import { QrLoginService } from './qr-login.service';

/** Header con el token de la sesion QR en las consultas de estado e imagen (fuera de la URL). */
const QR_TOKEN_HEADER = 'x-qr-login-token';

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  maxAge: 60 * 60 * 1000,
  path: '/',
};

const REFRESH_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  maxAge: REFRESH_TOKEN_TTL_MS,
  path: '/',
};

const SUCCESS_HTML = `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Time QR</title>
  <style>
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; font-family: system-ui, 'Segoe UI', Roboto, sans-serif; background: #eef3f0; color: #22302b; }
    .card { background: #fff; border-radius: 20px; padding: 40px 36px; text-align: center; box-shadow: 0 18px 50px rgba(20, 40, 32, 0.12); max-width: 320px; }
    .dot { width: 14px; height: 14px; border-radius: 50%; background: #2fbf71; display: inline-block; margin-bottom: 14px; }
    h1 { font-size: 20px; margin: 0 0 8px; }
    p { font-size: 14px; margin: 0; color: #6b7b74; }
  </style>
</head>
<body>
  <div class="card">
    <span class="dot"></span>
    <h1>Sesion confirmada</h1>
    <p>Ya puedes iniciar sesion en la computadora.</p>
  </div>
</body>
</html>`;

const ERROR_HTML = `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Time QR</title></head><body><h1>Codigo invalido o expirado</h1></body></html>`;

function extractBearerOrCookie(req: Request): string {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  const cookieToken = (req as unknown as { cookies?: Record<string, string> })
    .cookies?.token;
  return cookieToken ?? '';
}

@Controller('qr-login')
export class QrLoginController {
  constructor(private readonly qrLoginService: QrLoginService) {}

  @Post()
  async create(@Req() req: Request) {
    const origin = getPublicOrigin(req);
    return this.qrLoginService.create(origin);
  }

  @Get(':id')
  async getStatus(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Res({ passthrough: true }) res: Response,
    @Headers(QR_TOKEN_HEADER) token?: string,
  ) {
    const result = await this.qrLoginService.getStatus(id, token ?? '');
    if (result.status === 'approved' && result.token) {
      res.cookie('token', result.token, COOKIE_OPTIONS);
      if (result.refreshToken) {
        res.cookie(
          'refresh_token',
          result.refreshToken,
          REFRESH_COOKIE_OPTIONS,
        );
      }
    }
    return {
      id: result.id,
      status: result.status,
      expiresAt: result.expiresAt,
      user: result.user,
    };
  }

  @Get(':id/qr')
  async getQr(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Headers(QR_TOKEN_HEADER) token: string | undefined,
    @Query('format') format: string | undefined,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const origin = getPublicOrigin(req);
    const qrToken = token ?? '';
    if (format === 'png') {
      const buffer = await this.qrLoginService.getQrBuffer(id, qrToken, origin);
      res.setHeader('Content-Type', 'image/png');
      res.end(buffer);
      return;
    }
    const data = await this.qrLoginService.getQr(id, qrToken, origin);
    if (format === 'svg') {
      res.setHeader('Content-Type', 'image/svg+xml; charset=utf-8');
      res.send(data.svg);
      return;
    }
    return data;
  }

  // El token del QR viaja en la URL porque es el contenido que escanea el
  // celular. El JWT del aprobador nunca va en la URL: solo cookie o Bearer.
  @Get(':id/approve')
  async approve(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Query('token') token: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const session = await this.qrLoginService.approve(
      id,
      token,
      extractBearerOrCookie(req),
    );
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.status(200).send(session ? SUCCESS_HTML : ERROR_HTML);
  }

  @Post(':id/approve')
  @HttpCode(200)
  async approvePost(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() body: { token?: string } | undefined,
    @Req() req: Request,
  ) {
    const token = body?.token ?? '';
    return this.qrLoginService.approveJson(
      id,
      token,
      extractBearerOrCookie(req),
    );
  }
}
