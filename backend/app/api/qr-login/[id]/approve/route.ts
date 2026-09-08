import { NextResponse } from 'next/server'
import { approveQrSession } from '../../_store'

export const dynamic = 'force-dynamic'

type Params = { params: Promise<{ id: string }> }

export async function GET(req: Request, { params }: Params) {
  const { id } = await params
  const url = new URL(req.url)
  const token = url.searchParams.get('token') ?? ''
  const session = approveQrSession(id, token)

  const html = `<!doctype html>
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
</html>`

  const body = session
    ? html
    : `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Time QR</title></head><body><h1>Codigo invalido o expirado</h1></body></html>`

  return new NextResponse(body, {
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  })
}