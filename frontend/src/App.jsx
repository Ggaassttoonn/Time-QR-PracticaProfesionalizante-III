import { useEffect, useMemo, useState } from 'react'
import useAuth from './hooks/useAuth'
import { AUTH_EXPIRED_EVENT } from './api/client'
import useTheme from './hooks/useTheme'
import LoginView from './components/LoginView'
import DashboardView from './components/DashboardView'
import UsuariosView from './components/UsuariosView'
import CateringView from './components/CateringView'
import BilleteraView from './components/BilleteraView'
import EstacionamientosView from './components/EstacionamientosView'
import CalendarioView from './components/CalendarioView'
import DashboardPrub from './components/Dashboard.prub.jsx'
import EntranceView from './components/EntranceView'
import CheckoutResultView from './components/CheckoutResultView'
import QrApproveView from './components/QrApproveView'
import CommandPalette from './components/CommandPalette'
import MapModal from './components/MapModal'
import './components/styles/god.css'

function getEntradaTokenFromPath() {
  const match = window.location.pathname.match(/^\/entrada\/([^/]+)/)
  return match ? match[1] : null
}

function getQrLoginParamsFromUrl() {
  const match = window.location.pathname.match(/^\/qr-login\/([^/]+)/)
  if (!match) return null
  const params = new URLSearchParams(window.location.search)
  return {
    id: match[1],
    token: params.get('token') ?? '',
  }
}

function getCheckoutStatusFromPath() {
  const match = window.location.pathname.match(/^\/checkout\/(success|failure|pending)/)
  return match ? match[1] : null
}

function getRoute() {
  const token = getEntradaTokenFromPath()
  if (token) return { name: 'entrada', extra: token }
  const checkoutStatus = getCheckoutStatusFromPath()
  if (checkoutStatus) return { name: 'checkout-result', extra: checkoutStatus }
  const qrParams = getQrLoginParamsFromUrl()
  if (qrParams) return { name: 'qr-login', extra: qrParams }
  if (window.location.pathname === '/dashboard') return { name: 'dashboard' }
  if (window.location.pathname === '/catering') return { name: 'catering' }
  if (window.location.pathname === '/billetera' || window.location.pathname === '/entradas') return { name: 'billetera' }
  if (window.location.pathname === '/estacionamientos') return { name: 'estacionamientos' }
  if (window.location.pathname === '/calendario') return { name: 'calendario' }
  if (window.location.pathname === '/usuarios') return { name: 'usuarios' }
  if (window.location.pathname === '/prub') return { name: 'prub' }
  return { name: 'login' }
}

function App() {
  const auth = useAuth()
  const theme = useTheme()
  const [, forceRender] = useState(0)
  const [paletteOpen, setPaletteOpen] = useState(false)

  function navigate(pathname) {
    window.history.pushState(null, '', pathname)
    forceRender((n) => n + 1)
  }

  async function handleFormSubmit(event) {
    event.preventDefault()
    // login() devuelve el usuario resultante: no podemos leer auth.user
    // aca porque el estado del closure quedo viejo tras el await.
    const loggedUser = await auth.login(auth.email)
    if (loggedUser) {
      navigate('/dashboard')
    }
  }

  function handleLogout() {
    auth.logout()
    navigate('/')
  }

  // Restaurar sesion al montar
  const { refreshSession } = auth
  useEffect(() => {
    refreshSession()
  }, [refreshSession])

  // Si se vuelve al login (p. ej. flecha "atras"), cerramos la sesion
  // para mostrar el login limpio en vez de la pantalla de codigo QR.
  useEffect(() => {
    if (route.name === 'login' && auth.user) {
      auth.logout()
    }
  }, []) // solo al montar

  // El token del JWT vence (por defecto a la hora): si el backend responde
  // 401, cerramos la sesion local y volvemos al login con un mensaje claro,
  // en vez de dejar la app abierta pero sin poder operar (p. ej. pagar).
  const { setUser, setFormError } = auth
  useEffect(() => {
    function onUnauthorized() {
      setUser(null)
      setFormError('Tu sesión expiró. Iniciá sesión de nuevo para continuar.')
      window.history.pushState(null, '', '/login')
      forceRender((n) => n + 1)
    }
    window.addEventListener(AUTH_EXPIRED_EVENT, onUnauthorized)
    return () =>
      window.removeEventListener(AUTH_EXPIRED_EVENT, onUnauthorized)
  }, [setUser, setFormError])

  // Atras/adelante del navegador: history.pushState no dispara eventos,
  // asi que sin este listener la vista quedaria desactualizada.
  useEffect(() => {
    function onPopState() {
      forceRender((n) => n + 1)
      const newRoute = getRoute()
      if (newRoute.name === 'login' && auth.user) {
        auth.logout()
      }
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [auth.user])

  // Ctrl+K / Cmd+K global
  useEffect(() => {
    function onKeyDown(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((v) => !v)
      }
      if (e.key === 'Escape') setPaletteOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const route = getRoute()

  const commands = useMemo(() => {
    const base = [
      {
        id: 'theme',
        label: theme.isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro',
        desc: `Actual: ${theme.theme} — Ctrl+K → tema`,
        icon: theme.isDark ? '☀️' : '🌙',
        hotkey: 'T',
        keywords: ['tema', 'theme', 'dark', 'light', 'claro', 'oscuro'],
        action: () => theme.toggle(),
      },
      {
        id: 'panel',
        label: 'Ir al Panel admin',
        desc: '/dashboard — bento + stats + glass',
        icon: '▦',
        keywords: ['panel', 'dashboard', 'admin', 'bento'],
        action: () => navigate('/dashboard'),
      },
      {
        id: 'catering',
        label: 'Ir a Catering',
        desc: '/catering — opciones de catering para eventos',
        icon: '◍',
        keywords: ['catering', 'comida', 'menu', 'servicios'],
        action: () => navigate('/catering'),
      },
      {
        id: 'billetera',
        label: 'Ir a Billetera',
        desc: '/billetera — tarjetas y saldo',
        icon: '💳',
        keywords: ['billetera', 'wallet', 'tarjetas', 'saldo', 'pagos'],
        action: () => navigate('/billetera'),
      },
      {
        id: 'estacionamientos',
        label: 'Ir a Estacionamientos',
        desc: '/estacionamientos — playas y cupos',
        icon: '🅿️',
        keywords: ['estacionamientos', 'parking', 'playa', 'autos', 'cupos'],
        action: () => navigate('/estacionamientos'),
      },
      {
        id: 'calendario',
        label: 'Ir a Calendario',
        desc: '/calendario — eventos del mes',
        icon: '📅',
        keywords: ['calendario', 'calendar', 'mes', 'fecha', 'eventos'],
        action: () => navigate('/calendario'),
      },
      {
        id: 'prub',
        label: 'Ir a pruebas de diseño',
        desc: '/prub — banco de diseño',
        icon: '🎨',
        keywords: ['prub', 'prueba', 'diseño', 'test', 'experimentos'],
        action: () => navigate('/prub'),
      },
      {
        id: 'login',
        label: 'Ir al Login',
        desc: '/ — glassmorphism + QR glow',
        icon: '◈',
        keywords: ['login', 'inicio', 'auth'],
        action: () => navigate('/'),
      },
    ]
    if (auth.user?.rol === 'admin') {
      base.push({
        id: 'usuarios',
        label: 'Ir a Usuarios (Admins)',
        desc: '/usuarios — gestión de roles de usuarios',
        icon: '👥',
        keywords: ['usuarios', 'roles', 'admins', 'admin'],
        action: () => navigate('/usuarios'),
      })
    }
    if (auth.user) {
      base.push({
        id: 'logout',
        label: 'Cerrar sesión',
        desc: auth.user.email,
        icon: '↩',
        keywords: ['logout', 'salir', 'cerrar'],
        action: handleLogout,
      })
    }
    if (route.name !== 'entrada') {
      base.push({
        id: 'demo-entrada',
        label: 'Probar flujo Entrada válida',
        desc: '/entrada/demo — valida QR en puerta',
        icon: 'QR',
        keywords: ['entrada', 'qr', 'demo', 'valida'],
        action: () => navigate('/entrada/demo-token-god'),
      })
    }
    return base
  }, [theme.theme, theme.isDark, auth.user, route.name]) // eslint-disable-line react-hooks/exhaustive-deps

  let view
  if (route.name === 'entrada') {
    view = <EntranceView token={route.extra} theme={theme} user={auth.user} onNavigate={navigate} />
  } else if (route.name === 'checkout-result') {
    view = <CheckoutResultView status={route.extra} onNavigate={navigate} />
  } else if (route.name === 'qr-login') {
    view = (
      <QrApproveView
        sessionId={route.extra.id}
        qrToken={route.extra.token}
        user={auth.user}
        auth={auth}
        theme={theme}
        onNavigate={navigate}
      />
    )
  } else if (route.name === 'dashboard' && auth.user) {
    view = <DashboardView user={auth.user} onLogout={handleLogout} theme={theme} onOpenPalette={() => setPaletteOpen(true)} onNavigate={navigate} />
  } else if (route.name === 'billetera' && auth.user) {
    view = <BilleteraView user={auth.user} onLogout={handleLogout} theme={theme} onOpenPalette={() => setPaletteOpen(true)} onNavigate={navigate} />
  } else if (route.name === 'estacionamientos' && auth.user) {
    view = <EstacionamientosView user={auth.user} onLogout={handleLogout} theme={theme} onOpenPalette={() => setPaletteOpen(true)} onNavigate={navigate} />
  } else if (route.name === 'calendario' && auth.user) {
    view = <CalendarioView user={auth.user} onLogout={handleLogout} theme={theme} onOpenPalette={() => setPaletteOpen(true)} onNavigate={navigate} />
  } else if (route.name === 'catering' && auth.user) {
    view = <CateringView user={auth.user} onLogout={handleLogout} theme={theme} onOpenPalette={() => setPaletteOpen(true)} onNavigate={navigate} />
  } else if (route.name === 'usuarios' && auth.user) {
    if (auth.user.rol !== 'admin') {
      view = <DashboardView user={auth.user} onLogout={handleLogout} theme={theme} onOpenPalette={() => setPaletteOpen(true)} onNavigate={navigate} />
    } else {
      view = <UsuariosView user={auth.user} onLogout={handleLogout} theme={theme} onOpenPalette={() => setPaletteOpen(true)} onNavigate={navigate} />
    }
  } else if (route.name === 'prub') {
    view = <DashboardPrub theme={theme} />
  } else {
    view = (
      <LoginView
        mode="login"
        user={auth.user}
        auth={auth}
        onSubmit={handleFormSubmit}
        onLogout={handleLogout}
        onGoDashboard={() => navigate('/dashboard')}
        onNavigate={navigate}
        theme={theme}
      />
    )
  }

  return (
    <>
      {view}
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} commands={commands} />
      <MapModal />
      {route.name !== 'dashboard' && route.name !== 'usuarios' && route.name !== 'catering' && route.name !== 'billetera' && route.name !== 'estacionamientos' && route.name !== 'calendario' && (
        <button
          className="kbd-hint"
          onClick={() => setPaletteOpen(true)}
          aria-label="Abrir paleta de comandos Ctrl+K"
          type="button"
        >
          <span>⌘</span> <kbd>Ctrl+K</kbd>
        </button>
      )}
    </>
  )
}

export default App
