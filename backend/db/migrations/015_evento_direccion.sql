-- Agrega columna de direccion para ubicar el evento en Google Maps
ALTER TABLE eventos ADD COLUMN IF NOT EXISTS direccion VARCHAR(300);
