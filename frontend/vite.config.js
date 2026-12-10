// =============================================================================
// ARCHIVO: frontend/vite.config.js
// FUNCION: Configuracion de Vite para desarrollo y build del frontend React.
// Lee variables .env desde la raiz del monorepo y redirige /api al backend local.
// =============================================================================
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // El .env.local del proyecto vive en la raiz del repo (junto al de backend).
  // Sin esto Vite solo lee frontend/.env*, por lo que VITE_GOOGLE_CLIENT_ID y
  // VITE_MP_PUBLIC_KEY quedaban undefined en desarrollo.
  envDir: '..',
  plugins: [react()],
  server: {
    host: true,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        // Conservamos el Host del navegador (localhost:5173) para que el flujo
        // OAuth por redireccion arme un redirect_uri que Google acepta y luego
        // vuelva al puerto de Vite, no al del backend.
        changeOrigin: false,
      },
    },
  },
})
