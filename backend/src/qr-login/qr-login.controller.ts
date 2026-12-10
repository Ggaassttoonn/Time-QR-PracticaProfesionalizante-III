// =============================================================================
// ARCHIVO: backend/src/qr-login/qr-login.controller.ts
// FUNCION: Controlador de inicio de sesion mediante QR (/api/qr-login/*).
// Crea una sesion pendiente en PC, genera su QR, permite aprobarla desde otro
// dispositivo autenticado y entrega las cookies JWT al navegador que espera.
// =============================================================================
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
import { opcionesCookieSesion } from '../common/helpers/cookie.helper';
import { getPublicOrigin } from '../common/helpers/public-origin.helper';
import { REFRESH_TOKEN_TTL_MS } from '../auth/auth.service';
import { QrLoginService } from './qr-login.service';

/** Header con el token de la sesion QR en las consultas de estado e imagen (fuera de la URL). */
const QR_TOKEN_HEADER = 'x-qr-login-token';

/**
 * Pagina que abre el celular al escanear el QR. El token viaja en el fragmento
 * (#token=...): el navegador no lo envia al servidor, asi que no queda en logs
 * ni en el header Referer. La pagina lo lee en el cliente, borra el fragmento
 * del historial y aprueba con POST (el JWT del aprobador va por cookie).
 */
const APPROVE_PAGE_HTML = `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Time QR</title>
  <style>
    body { margin: 0; min-height: 100vh; display: grid; place-items: center; font-family: system-ui, 'Segoe UI', Roboto, sans-serif; background: #eef3f0; color: #22302b; }
    .card { background: #fff; border-radius: 20px; padding: 40px 36px; text-align: center; box-shadow: 0 18px 50px rgba(20, 40, 32, 0.12); max-width: 320px; }
    .dot { width: 14px; height: 14px; border-radius: 50%; background: #9aa8a1; display: inline-block; margin-bottom: 14px; }
    h1 { font-size: 20px; margin: 0 0 8px; }
    p { font-size: 14px; margin: 0; color: #6b7b74; }
  </style>
</head>
<body>
  <div class="card">
    <span class="dot" id="dot"></span>
    <h1 id="titulo">Confirmando sesion...</h1>
    <p id="detalle"></p>
  </div>
  <script>
    (function () {
      var token = new URLSearchParams(location.hash.slice(1)).get('token') || '';
      history.replaceState(null, '', location.pathname);
      var dot = document.getElementById('dot');
      var titulo = document.getElementById('titulo');
      var detalle = document.getElementById('detalle');
      function mostrar(ok, t, d) {
        dot.style.background = ok ? '#2fbf71' : '#d64545';
        titulo.textContent = t;
        detalle.textContent = d;
      }
      if (!token) {
        mostrar(false, 'Codigo invalido o expirado', 'Volve a escanear el QR desde la computadora.');
        return;
      }
      fetch(location.pathname, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: token })
      }).then(function (r) {
        if (r.ok) return mostrar(true, 'Sesion confirmada', 'Ya puedes iniciar sesion en la computadora.');
        if (r.status === 401) return mostrar(false, 'Inicia sesion en tu celular', 'Abri Time QR, inicia sesion y volve a escanear el codigo.');
        if (r.status === 409) return mostrar(false, 'Codigo invalido o expirado', 'Volve a escanear el QR desde la computadora.');
        mostrar(false, 'No se pudo confirmar', 'Intenta de nuevo.');
      }).catch(function () {
        mostrar(false, 'Sin conexion', 'Intenta de nuevo.');
      });
    })();
  </script>
</body>
</html>`;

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
      res.cookie(
        'token',
        result.token,
        opcionesCookieSesion(res, 60 * 60 * 1000),
      );
      if (result.refreshToken) {
        res.cookie(
          'refresh_token',
          result.refreshToken,
          opcionesCookieSesion(res, REFRESH_TOKEN_TTL_MS),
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

  // Sirve la pagina del celular. No aprueba nada ni recibe el token: la
  // aprobacion es el POST de abajo, con el token en el body.
  @Get(':id/approve')
  approvePage(
    @Param('id', new ParseUUIDPipe({ version: '4' })) _id: string,
    @Res() res: Response,
  ) {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).send(APPROVE_PAGE_HTML);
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
