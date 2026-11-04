-- Time QR - Permite cancelar una entrada (status 'cancelada')
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_enum
    WHERE enumlabel = 'cancelada'
      AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'entrada_status')
  ) THEN
    ALTER TYPE entrada_status ADD VALUE 'cancelada';
  END IF;
END $$;
