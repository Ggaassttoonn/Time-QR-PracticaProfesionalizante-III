// =============================================================================
// ARCHIVO: backend/src/database/raw-rows.ts
// FUNCION: Helpers tipados (primeraFila y filaDevuelta) para extraer filas de
// resultados RETURNING en consultas INSERT/UPDATE/DELETE del QueryBuilder TypeORM.
// =============================================================================
/**
 * Filas devueltas por un UPDATE/INSERT/DELETE ... RETURNING ejecutado con el
 * QueryBuilder de TypeORM. `raw` llega sin tipo, asi que se tipa aqui una sola vez.
 */
type ResultadoConFilas = { raw: unknown };

/** Primera fila devuelta, o null si la consulta no afecto ninguna. */
export function primeraFila<T>(resultado: ResultadoConFilas): T | null {
  const filas = resultado.raw as T[];
  return filas[0] ?? null;
}

/** Primera fila devuelta, para los casos en que la fila siempre existe (INSERT). */
export function filaDevuelta<T>(resultado: ResultadoConFilas): T {
  return (resultado.raw as T[])[0];
}
