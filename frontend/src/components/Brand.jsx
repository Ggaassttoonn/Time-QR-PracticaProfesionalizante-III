// =============================================================================
// ARCHIVO: frontend/src/components/Brand.jsx
// FUNCION: Componente reutilizable de identidad visual (marca TimeQr) que
// genera y muestra dinamicamente un mini codigo QR junto al logotipo.
// =============================================================================
import { useEffect, useState } from 'react'
import QRCode from 'qrcode'

export default function Brand() {
  const [qr, setQr] = useState(null)

  useEffect(() => {
    QRCode.toDataURL('TIME QR', {
      width: 300,
      margin: 3,
      color: { dark: '#0a0a0a', light: '#ffffff' },
    }).then(setQr)
  }, [])

  return (
    <header className="brand">
      <span className="brand-mark">
        {qr ? <img src={qr} alt="Código QR" /> : 'QR'}
      </span>
      <span className="brand-name">TimeQr</span>
    </header>
  )
}
