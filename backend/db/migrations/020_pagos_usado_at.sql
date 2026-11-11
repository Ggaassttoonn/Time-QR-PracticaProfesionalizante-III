-- Time QR - marca de "usado" para pagos sin entidad propia (lugares de
-- estacionamiento alquilados desde el mapa interactivo).
--
-- Las entradas tienen su propio status ('usada'); los lugares de
-- estacionamiento no tienen una fila propia donde guardar eso, asi que se
-- guarda en el pago mismo: cuando el staff valida el ingreso de un lugar,
-- se marca aca para que deje de aparecer en la billetera del comprador.

ALTER TABLE pagos ADD COLUMN IF NOT EXISTS usado_at TIMESTAMPTZ;
