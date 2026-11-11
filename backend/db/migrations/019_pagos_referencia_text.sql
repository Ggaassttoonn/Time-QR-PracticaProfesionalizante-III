-- Time QR - referencia_id como texto
--
-- Los pagos de lugares de estacionamiento usan codigos propios (ej:
-- "lugar-z9") en referencia_id, no UUIDs. La columna era UUID y hacia
-- reventar las consultas con "invalid input syntax for type uuid".
-- No tiene FK ni indices propios, asi que el cambio de tipo es directo.

ALTER TABLE pagos
  ALTER COLUMN referencia_id TYPE VARCHAR(80) USING referencia_id::text;
