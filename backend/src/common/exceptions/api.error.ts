// =============================================================================
// ARCHIVO: backend/src/common/exceptions/api.error.ts
// FUNCION: Excepcion personalizada ApiError con codigo de estado HTTP explicito.
// Es capturada por HttpExceptionFilter para devolver { "error": mensaje }.
// =============================================================================
export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
    this.name = 'ApiError';
  }
}
