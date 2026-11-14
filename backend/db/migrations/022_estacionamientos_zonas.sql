-- Time QR - Zonas/botones configurables del mapa de estacionamiento.
--
-- Permite que admins y organizadores guarden los botones del estacionamiento
-- con sus nombres personalizados, posiciones (x, y) y estado de ocupacion,
-- para que los usuarios normales vean el nombre de cada lugar al pagar.

ALTER TABLE estacionamientos ADD COLUMN IF NOT EXISTS zonas JSONB;
