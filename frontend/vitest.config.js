// =============================================================================
// ARCHIVO: frontend/vitest.config.js
// FUNCION: Configuracion de Vitest para pruebas unitarias y de componentes React.
// Extiende vite.config.js, activa entorno jsdom y carga src/test/setup.js.
// =============================================================================
import { fileURLToPath } from 'node:url'
import { defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config.js'

const setupFile = fileURLToPath(new URL('./src/test/setup.js', import.meta.url))

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: [setupFile],
      include: ['src/**/*.test.{js,jsx}'],
    },
  }),
)
