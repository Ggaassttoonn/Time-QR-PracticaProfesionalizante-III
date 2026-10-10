-- Time QR - Sprint 6
-- Estacionamientos (playas y cupos). Entidad standalone: no depende de eventos,
-- refleja los campos que hoy gestiona el frontend (EstacionamientosView).

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'estacionamiento_estado') THEN
    CREATE TYPE estacionamiento_estado AS ENUM ('disponible', 'lleno', 'cerrado');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS estacionamientos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre VARCHAR(120) NOT NULL CHECK (char_length(nombre) > 0),
  lugar VARCHAR(200) NOT NULL CHECK (char_length(lugar) > 0),
  capacidad INTEGER NOT NULL CHECK (capacidad > 0),
  ocupados INTEGER NOT NULL DEFAULT 0 CHECK (ocupados >= 0),
  precio NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (precio >= 0),
  estado estacionamiento_estado NOT NULL DEFAULT 'disponible',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_estacionamientos_cupo CHECK (ocupados <= capacidad)
);

CREATE INDEX IF NOT EXISTS idx_estacionamientos_estado ON estacionamientos(estado);
CREATE INDEX IF NOT EXISTS idx_estacionamientos_nombre ON estacionamientos(nombre);

DROP TRIGGER IF EXISTS trg_estacionamientos_updated_at ON estacionamientos;
CREATE TRIGGER trg_estacionamientos_updated_at
  BEFORE UPDATE ON estacionamientos
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
