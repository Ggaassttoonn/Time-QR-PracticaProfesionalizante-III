-- Time QR - Sprint 6
-- Precio real de entrada y tabla de pagos (Mercado Pago)

ALTER TABLE eventos ADD COLUMN IF NOT EXISTS precio NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (precio >= 0);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'pago_estado') THEN
    CREATE TYPE pago_estado AS ENUM ('pendiente', 'aprobado', 'rechazado');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS pagos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  evento_id UUID NOT NULL REFERENCES eventos(id) ON DELETE RESTRICT,
  usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  entrada_id UUID REFERENCES entradas(id) ON DELETE SET NULL,
  monto NUMERIC(12, 2) NOT NULL CHECK (monto >= 0),
  estado pago_estado NOT NULL DEFAULT 'pendiente',
  mp_preference_id VARCHAR(80),
  mp_payment_id VARCHAR(80),
  detalle VARCHAR(240),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pagos_evento ON pagos(evento_id);
CREATE INDEX IF NOT EXISTS idx_pagos_usuario ON pagos(usuario_id);
CREATE INDEX IF NOT EXISTS idx_pagos_estado ON pagos(estado);
CREATE INDEX IF NOT EXISTS idx_pagos_mp_payment ON pagos(mp_payment_id);

DROP TRIGGER IF EXISTS trg_pagos_updated_at ON pagos;
CREATE TRIGGER trg_pagos_updated_at
  BEFORE UPDATE ON pagos
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
