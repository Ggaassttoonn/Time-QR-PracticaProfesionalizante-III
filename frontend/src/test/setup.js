// =============================================================================
// ARCHIVO: frontend/src/test/setup.js
// FUNCION: Inicializacion global de Vitest para el frontend. Registra matchers
// de jest-dom y limpia el DOM virtual de Testing Library tras cada prueba.
// =============================================================================
import '@testing-library/jest-dom/vitest'
import { afterEach } from 'vitest'
import { cleanup } from '@testing-library/react'

afterEach(() => {
  cleanup()
})
