-- =============================================================================
-- ARCHIVO: backend/db/migrations/001_schema.sql
-- FUNCION: Primera migracion SQL. Crea el esquema base de PostgreSQL:
--   extension pgcrypto, tipos ENUM (roles, estados) y las tablas principales.
-- =============================================================================
-- Time QR - Sprint 3
-- Esquema inicial PostgreSQL segun docs/modelo-de-datos.md

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Enumeraciones
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'rol') THEN
    CREATE TYPE rol AS ENUM ('admin', 'organizer', 'staff', 'participant');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'evento_estado') THEN
    CREATE TYPE evento_estado AS ENUM ('borrador', 'publicado', 'cancelado');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'entrada_status') THEN
    CREATE TYPE entrada_status AS ENUM ('valida', 'usada', 'expirada');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'acceso_resultado') THEN
    CREATE TYPE acceso_resultado AS ENUM ('aceptada', 'rechazada', 'usada', 'expirada');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'sesion_qr_status') THEN
    CREATE TYPE sesion_qr_status AS ENUM ('pending', 'approved', 'expired');
  END IF;
END $$;

-- Tabla: usuarios
CREATE TABLE IF NOT EXISTS usuarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  nombre VARCHAR(120) NOT NULL,
  rol rol NOT NULL DEFAULT 'participant',
  activo BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_usuarios_rol ON usuarios(rol);

-- Tabla: eventos
CREATE TABLE IF NOT EXISTS eventos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organizador_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  nombre VARCHAR(160) NOT NULL,
  descripcion TEXT,
  lugar VARCHAR(200) NOT NULL,
  fecha_hora TIMESTAMPTZ NOT NULL,
  entradas_disponibles INTEGER NOT NULL CHECK (entradas_disponibles >= 0),
  imagen_url VARCHAR(500),
  estado evento_estado NOT NULL DEFAULT 'borrador',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_eventos_organizador ON eventos(organizador_id);
CREATE INDEX IF NOT EXISTS idx_eventos_estado_fecha ON eventos(estado, fecha_hora);

-- Tabla: entradas
CREATE TABLE IF NOT EXISTS entradas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token UUID NOT NULL UNIQUE,
  evento_id UUID NOT NULL REFERENCES eventos(id) ON DELETE RESTRICT,
  titular_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  status entrada_status NOT NULL DEFAULT 'valida',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '24 hours'),
  used_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_entradas_token ON entradas(token);
CREATE INDEX IF NOT EXISTS idx_entradas_evento_status ON entradas(evento_id, status);
CREATE INDEX IF NOT EXISTS idx_entradas_titular ON entradas(titular_id);

-- Tabla: accesos
CREATE TABLE IF NOT EXISTS accesos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entrada_id UUID NOT NULL REFERENCES entradas(id) ON DELETE RESTRICT,
  evento_id UUID NOT NULL REFERENCES eventos(id) ON DELETE RESTRICT,
  operador_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
  resultado acceso_resultado NOT NULL,
  detalle VARCHAR(240),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_accesos_evento_created ON accesos(evento_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_accesos_entrada ON accesos(entrada_id);
CREATE INDEX IF NOT EXISTS idx_accesos_operador ON accesos(operador_id);

-- Tabla: sesiones_qr
CREATE TABLE IF NOT EXISTS sesiones_qr (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token UUID NOT NULL,
  usuario_id UUID REFERENCES usuarios(id) ON DELETE CASCADE,
  status sesion_qr_status NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '2 minutes')
);

CREATE INDEX IF NOT EXISTS idx_sesiones_qr_status ON sesiones_qr(status);

-- Funcion para actualizar updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_usuarios_updated_at ON usuarios;
CREATE TRIGGER trg_usuarios_updated_at
  BEFORE UPDATE ON usuarios
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS trg_eventos_updated_at ON eventos;
CREATE TRIGGER trg_eventos_updated_at
  BEFORE UPDATE ON eventos
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
