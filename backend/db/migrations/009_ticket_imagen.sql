-- Agrega columna para imagen del ticket (portada vs ticket)
ALTER TABLE eventos ADD COLUMN IF NOT EXISTS ticket_imagen_url VARCHAR(500);