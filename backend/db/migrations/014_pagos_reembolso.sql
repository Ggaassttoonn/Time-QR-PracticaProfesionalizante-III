-- Time QR - Reembolso de pagos al cancelar una entrada
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_enum
    WHERE enumlabel = 'reembolsado'
      AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'pago_estado')
  ) THEN
    ALTER TYPE pago_estado ADD VALUE 'reembolsado';
  END IF;
END $$;

ALTER TABLE pagos ADD COLUMN IF NOT EXISTS mp_refund_id VARCHAR(80);
ALTER TABLE pagos ADD COLUMN IF NOT EXISTS reembolsado_at TIMESTAMPTZ;
