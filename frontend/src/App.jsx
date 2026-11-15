import { useEffect, useState } from 'react'
import useAuth from './hooks/useAuth'
import { AUTH_EXPIRED_EVENT, fetchMe, saveSession } from './api/client'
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

  // Restaurar sesion al montar o procesar retorno de OAuth de Google
  const { refreshSession, acceptSession, setFormError } = auth
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const googleToken = params.get('google_token')
    const googleRefreshToken = params.get('google_refresh_token')
    const googleError = params.get('google_error')

    if (googleError) {
      setFormError(googleError)
      window.history.replaceState(null, '', window.location.pathname)
      refreshSession()
      return
    }

    if (googleToken) {
      saveSession(googleToken, null, googleRefreshToken)
      fetchMe()
        .then((data) => {
          acceptSession(googleToken, data.user, googleRefreshToken)
          window.history.replaceState(null, '', '/dashboard')
          forceRender((n) => n + 1)
        })
        .catch(() => {
          setFormError('No se pudo completar el inicio de sesión con Google.')
          window.history.replaceState(null, '', '/')
          forceRender((n) => n + 1)
        })
      return
    }

    refreshSession()
  }, [refreshSession, acceptSession, setFormError])

  // El token del JWT vence (por defecto a la hora): si el backend responde
  // 401, cerramos la sesion local y volvemos al login con un mensaje claro,
  // en vez de dejar la app abierta pero sin poder operar (p. ej. pagar).
  const { setUser } = auth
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

  const route = getRoute()

  useEffect(() => {
    // Evita quedar con scroll/bloqueos heredados tras navegaciones entre vistas.
    document.body.style.overflow = ''
    document.body.style.pointerEvents = ''
    document.body.removeAttribute('inert')
    const root = document.getElementById('root')
    if (root) root.removeAttribute('inert')
  }, [route])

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
    view = <DashboardView user={auth.user} onLogout={handleLogout} theme={theme} onNavigate={navigate} />
  } else if (route.name === 'billetera' && auth.user) {
    view = <BilleteraView user={auth.user} onLogout={handleLogout} theme={theme} onNavigate={navigate} />
  } else if (route.name === 'estacionamientos' && auth.user) {
    view = <EstacionamientosView user={auth.user} onLogout={handleLogout} theme={theme} onNavigate={navigate} />
  } else if (route.name === 'calendario' && auth.user) {
    view = <CalendarioView user={auth.user} onLogout={handleLogout} theme={theme} onNavigate={navigate} />
  } else if (route.name === 'catering' && auth.user) {
    view = <CateringView user={auth.user} onLogout={handleLogout} theme={theme} onNavigate={navigate} />
  } else if (route.name === 'usuarios' && auth.user) {
    if (auth.user.rol !== 'admin') {
      view = <DashboardView user={auth.user} onLogout={handleLogout} theme={theme} onNavigate={navigate} />
    } else {
      view = <UsuariosView user={auth.user} onLogout={handleLogout} theme={theme} onNavigate={navigate} />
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
      <MapModal />
    </>
  )
}

export default App
