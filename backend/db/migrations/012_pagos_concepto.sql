-- Time QR - Generalizar pagos a distintos conceptos
ALTER TABLE pagos ADD COLUMN IF NOT EXISTS concepto VARCHAR(40) NOT NULL DEFAULT 'evento';
ALTER TABLE pagos ADD COLUMN IF NOT EXISTS referencia_id UUID;
UPDATE pagos SET referencia_id = evento_id WHERE referencia_id IS NULL;
ALTER TABLE pagos ALTER COLUMN evento_id DROP NOT NULL;