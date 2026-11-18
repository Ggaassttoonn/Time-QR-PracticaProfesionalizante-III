-- Agrega clave foranea e indice faltantes en pagos.evento_id -> eventos(id)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_name = 'pagos' AND column_name = 'evento_id'
  ) THEN
    -- Limpia posibles referencias huerfanas antes de crear la FK
    UPDATE pagos
    SET evento_id = NULL
    WHERE evento_id IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM eventos e WHERE e.id = pagos.evento_id);

    IF NOT EXISTS (
      SELECT 1
      FROM pg_constraint
      WHERE conname = 'fk_pagos_evento'
    ) THEN
      ALTER TABLE pagos
        ADD CONSTRAINT fk_pagos_evento
        FOREIGN KEY (evento_id) REFERENCES eventos(id) ON DELETE SET NULL;
    END IF;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_pagos_evento_id ON pagos(evento_id);
