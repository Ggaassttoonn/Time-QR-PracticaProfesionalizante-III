// =============================================================================
// ARCHIVO: frontend/src/utils/googleAuthError.js
// FUNCION: Traduce codigos de error de Google Identity Services y OAuth a
// mensajes claros en espanol con indicaciones para corregir la configuracion.
// =============================================================================
// Mensajes para los errores que devuelve Google Identity Services (popup) o
// el flujo OAuth por redireccion. En vez de dejar el boton "girando" sin
// explicacion, traducimos los codigos habituales a una accion concreta.
const GOOGLE_ERROR_MESSAGES = {
  // El usuario cerro el popup: no es un error, no mostramos nada.
  popup_closed_by_user: '',
  popup_closed: '',
  access_denied: 'Cancelaste el inicio de sesión con Google.',
  origin_mismatch:
    'Google rechazó el origen de esta página. Agregá este dominio en "Orígenes autorizados de JavaScript" en Google Cloud Console.',
  redirect_uri_mismatch:
    'Google rechazó la URL de redirección. Agregá esta URL exacta en "URIs de redireccionamiento autorizados" en Google Cloud Console.',
  popup_failed_to_open:
    'El navegador bloqueó la ventana de Google. Habilitá las ventanas emergentes para este sitio e intentá de nuevo.',
  idpiframe_initialization_failed:
    'No se pudo cargar Google Identity Services. Revisá tu conexión o desactivá bloqueadores de contenido para este sitio.',
  invalid_client:
    'El Client ID de Google no es válido para este dominio. Verificá GOOGLE_CLIENT_ID y los orígenes autorizados.',
}

export function googleErrorMessage(code, detail) {
  if (code && code in GOOGLE_ERROR_MESSAGES) {
    return GOOGLE_ERROR_MESSAGES[code]
  }
  const extra = [code, detail].filter(Boolean).join(': ')
  return `No se pudo completar el inicio de sesión con Google${extra ? ` (${extra})` : ''}.`
}
