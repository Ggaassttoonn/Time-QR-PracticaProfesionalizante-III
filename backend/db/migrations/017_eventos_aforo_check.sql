-- Permite vender la ULTIMA entrada de un evento.
-- El CHECK original era (entradas_disponibles > 0), asi que al reservar el
-- ultimo lugar el UPDATE dejaba el valor en 0, violaba el CHECK y la API
-- devolvia 500 ("Error interno del servidor") en vez de emitir la entrada.
ALTER TABLE eventos DROP CONSTRAINT IF EXISTS eventos_aforo_check;
ALTER TABLE eventos
  ADD CONSTRAINT eventos_aforo_check CHECK (entradas_disponibles >= 0);
