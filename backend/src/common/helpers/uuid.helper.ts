// =============================================================================
// ARCHIVO: backend/src/common/helpers/uuid.helper.ts
// FUNCION: Valida si una cadena cumple el formato canonico UUID antes de usarla
// en consultas SQL/TypeORM contra columnas de tipo uuid.
// =============================================================================
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Valida el formato canonico de un UUID v4. Se usa antes de consultar por
 * ID en tablas cuyas claves son UUID: `referencia_id` de los pagos admite
 * codigos propios (ej: "lugar-z9" en estacionamientos) que Postgres
 * rechazaria al compararlos contra una columna UUID.
 */
export function isUuid(value: string | null | undefined): boolean {
  return typeof value === 'string' && UUID_RE.test(value.trim());
}
