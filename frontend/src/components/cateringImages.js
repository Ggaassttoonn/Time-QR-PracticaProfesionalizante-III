// =============================================================================
// ARCHIVO: frontend/src/components/cateringImages.js
// FUNCION: Mapa de ilustraciones SVG por categoria de catering usadas como
// imagen de referencia cuando un item del catalogo no tiene foto propia.
// =============================================================================
// Imágenes de referencia por tipo (categoría) de catering.
// Se usan en la vista de catálogo cuando el item no tiene imagen propia.
const CATERING_IMAGES = {
  platos: '/catering/platos.svg',
  postres: '/catering/postres.svg',
  bebidas: '/catering/bebidas.svg',
  entradas: '/catering/entradas.svg',
  transporte: '/catering/transporte.svg',
}

const DEFAULT_IMAGE = '/catering/otro.svg'

export function cateringImageFor(categoria) {
  if (!categoria) return DEFAULT_IMAGE
  const key = String(categoria).trim().toLowerCase()
  return CATERING_IMAGES[key] || DEFAULT_IMAGE
}

export const CATERING_DEFAULT_IMAGE = DEFAULT_IMAGE
