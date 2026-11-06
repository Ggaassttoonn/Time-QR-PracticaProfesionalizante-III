-- Time QR - Sprint 7
-- El admin decide si un evento tiene catering y/o estacionamiento habilitado.
-- Los estacionamientos quedan anclados a un evento especifico (igual que el catering).

ALTER TABLE eventos
  ADD COLUMN IF NOT EXISTS tiene_catering BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE eventos
  ADD COLUMN IF NOT EXISTS tiene_estacionamiento BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE estacionamientos
  ADD COLUMN IF NOT EXISTS evento_id UUID REFERENCES eventos(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_estacionamientos_evento ON estacionamientos(evento_id);
