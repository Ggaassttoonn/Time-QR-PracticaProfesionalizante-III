-- Time QR - Sprint 7
-- Ajustes de esquema/seed segun el contexto actual de la app (estacionamientos,
-- sesiones QR, tokens de recuperacion). Idempotente.

-- Sesiones QR: token consultable y usuario referenciable (login por QR).
CREATE UNIQUE INDEX IF NOT EXISTS idx_sesiones_qr_token ON sesiones_qr(token);
CREATE INDEX IF NOT EXISTS idx_sesiones_qr_usuario ON sesiones_qr(usuario_id);

-- Tokens de recuperacion: index por usuario ya existe; asegurar lookup por token usado.
CREATE INDEX IF NOT EXISTS idx_tokens_recuperacion_usado ON tokens_recuperacion(usado);

-- Estacionamientos demo (solo si la tabla esta vacia).
INSERT INTO estacionamientos (nombre, lugar, capacidad, ocupados, precio, estado)
SELECT * FROM (VALUES
  ('Playa Central', 'Av. Sarmiento 1200', 120, 45, 2500.00, 'disponible'::estacionamiento_estado),
  ('Playa Norte', 'Ruta 11 km 4', 80, 80, 2000.00, 'lleno'::estacionamiento_estado),
  ('Playa Sur', 'Calle 9 de Julio 450', 60, 0, 1800.00, 'disponible'::estacionamiento_estado)
) AS v(nombre, lugar, capacidad, ocupados, precio, estado)
WHERE NOT EXISTS (SELECT 1 FROM estacionamientos);