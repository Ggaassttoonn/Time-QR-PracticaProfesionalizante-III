-- Time QR - Sprint 6
-- Tokens de recuperacion de contrasena (RF-05, docs/modelo-de-datos.md)

CREATE TABLE IF NOT EXISTS tokens_recuperacion (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  token VARCHAR(64) NOT NULL UNIQUE,
  usado BOOLEAN NOT NULL DEFAULT false,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tokens_recuperacion_usuario ON tokens_recuperacion(usuario_id);
CREATE INDEX IF NOT EXISTS idx_tokens_recuperacion_token ON tokens_recuperacion(token);
