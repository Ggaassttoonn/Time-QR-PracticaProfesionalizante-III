-- 099: no-op. Esta migracion agregaba fk_pagos_evento (ON DELETE SET NULL) e
-- idx_pagos_evento_id, duplicando la FK pagos_evento_id_fkey (ON DELETE RESTRICT,
-- migracion 010) y el indice idx_pagos_evento (migracion 010).
-- Se deja vacia para que las bases nuevas no tengan objetos duplicados. Las bases
-- que ya la ejecutaron conservan esos objetos: ver ADR-013 y docs/decisiones.md.
SELECT 1;
