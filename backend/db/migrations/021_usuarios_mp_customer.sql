-- Time QR - tarjetas guardadas.
--
-- Los datos de la tarjeta NUNCA se guardan en esta base: quedan en la boveda
-- de Mercado Pago, asociados a un "customer". Aca solo se guarda el id de ese
-- customer, para poder listar las tarjetas del usuario y cobrarle pidiendole
-- unicamente el codigo de seguridad.

ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS mp_customer_id TEXT;
