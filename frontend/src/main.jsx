// =============================================================================
// ARCHIVO: frontend/src/main.jsx
// FUNCION: Punto de entrada de React. Monta <App /> dentro de #root (index.html),
// carga los estilos globales base y registra el Service Worker (PWA) en produccion.
// =============================================================================
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './components/styles/shared.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {})
  })
}
