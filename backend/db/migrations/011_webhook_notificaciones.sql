-- Time QR - Notificaciones de webhook (Mercado Pago)
CREATE TABLE IF NOT EXISTS webhook_notificaciones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tipo VARCHAR(60),
  payment_id VARCHAR(80),
  payload JSONB,
  estado VARCHAR(20) NOT NULL DEFAULT 'recibida',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  processed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_webhook_notif_payment ON webhook_notificaciones(payment_id);
CREATE INDEX IF NOT EXISTS idx_webhook_notif_estado ON webhook_notificaciones(estado);