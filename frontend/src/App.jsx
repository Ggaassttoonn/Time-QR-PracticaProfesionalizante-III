import { useState } from 'react'
import useAuth from './hooks/useAuth'
import LoginView from './components/LoginView'
import DashboardView from './components/DashboardView'
import EntranceView from './components/EntranceView'

function getEntradaTokenFromPath() {
  const match = window.location.pathname.match(/^\/entrada\/([^/]+)/)
  return match ? match[1] : null
}

function getRoute() {
  const token = getEntradaTokenFromPath()
  if (token) return { name: 'entrada', extra: token }
  if (window.location.pathname === '/dashboard') return { name: 'dashboard' }
  return { name: 'login' }
}

function App() {
  const auth = useAuth()
  const [, forceRender] = useState(0)

  function navigate(pathname) {
    window.history.pushState(null, '', pathname)
    forceRender((n) => n + 1)
  }

  function handleFormSubmit(event) {
    event.preventDefault()
    auth.login(auth.email)
    navigate('/dashboard')
  }

  function handleLogout() {
    auth.logout()
    navigate('/')
  }

  const route = getRoute()

  if (route.name === 'entrada') {
    return <EntranceView token={route.extra} />
  }

  if (route.name === 'dashboard' && auth.user) {
    return <DashboardView user={auth.user} onLogout={handleLogout} />
  }

  return (
    <LoginView
      mode={auth.user ? 'entrada' : 'login'}
      user={auth.user}
      auth={auth}
      onSubmit={handleFormSubmit}
      onLogout={handleLogout}
    />
  )
}

export default App