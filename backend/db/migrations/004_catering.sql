-- Time QR - Sprint 5
-- Catering por evento segun docs/modelo-de-datos.md

-- Tabla: catering
CREATE TABLE IF NOT EXISTS catering (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  evento_id UUID NOT NULL REFERENCES eventos(id) ON DELETE CASCADE,
  categoria VARCHAR(60) NOT NULL,
  nombre VARCHAR(160) NOT NULL,
  descripcion TEXT,
  precio NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (precio >= 0),
  activo BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_catering_evento ON catering(evento_id);
CREATE INDEX IF NOT EXISTS idx_catering_evento_activo ON catering(evento_id, activo);

DROP TRIGGER IF EXISTS trg_catering_updated_at ON catering;
CREATE TRIGGER trg_catering_updated_at
  BEFORE UPDATE ON catering
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();