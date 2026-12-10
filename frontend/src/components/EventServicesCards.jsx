// =============================================================================
// ARCHIVO: frontend/src/components/EventServicesCards.jsx
// FUNCION: Tarjetas interactivas de acciones rapidas de un evento para adquirir
// ticket de acceso, contratar catering o reservar lugar de estacionamiento.
// =============================================================================
import React from 'react'

const cards = [
  {
    key: 'ticket',
    title: 'Pagar ticket',
    subtitle: 'Tu acceso, listo en unos pasos',
    iconBg: 'rgba(140, 165, 75, 0.12)',
    iconBorder: 'rgba(160, 190, 85, 0.35)',
    iconColor: '#b5d55f',
    icon: '🎫',
    ring: 'rgba(160, 190, 85, 0.6)',
  },
  {
    key: 'catering',
    title: 'Catering',
    subtitle: 'Una pausa rica también es parte del plan',
    iconBg: 'rgba(135, 110, 165, 0.12)',
    iconBorder: 'rgba(155, 125, 190, 0.35)',
    iconColor: '#b99de0',
    icon: '🍽️',
    ring: 'rgba(155, 125, 190, 0.6)',
  },
  {
    key: 'parking',
    title: 'Estacionamiento',
    subtitle: 'Llega con tiempo y encuentra tu lugar',
    iconBg: 'rgba(160, 115, 90, 0.12)',
    iconBorder: 'rgba(185, 130, 100, 0.35)',
    iconColor: '#df9e7c',
    icon: 'P',
    ring: 'rgba(185, 130, 100, 0.6)',
  },
]

export default function EventServicesCards({
  onTicket,
  onCatering,
  onParking,
  hideTicket = false,
  tieneCatering = true,
  tieneEstacionamiento = true,
}) {
  const handlers = { ticket: onTicket, catering: onCatering, parking: onParking }
  const visibles = cards.filter((c) => {
    if (c.key === 'ticket') return !hideTicket
    if (c.key === 'catering') return tieneCatering
    if (c.key === 'parking') return tieneEstacionamiento
    return true
  })
  // Si el evento no tiene ninguno de los servicios, no mostramos la seccion.
  if (visibles.length === 0) return null
  return (
    <div style={{ width: '100%', maxWidth: 576, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 4px', marginBottom: 8 }}>

        <span style={{ fontSize: 12, fontWeight: 500, letterSpacing: '0.08em', color: '#6b7280', userSelect: 'none' }}>01 — 0{visibles.length}</span>
      </header>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }} role="list">
        {visibles.map((c) => (
          <div
            key={c.key}
            role="listitem"
            tabIndex={0}
            onClick={handlers[c.key]}
            style={{
              backgroundColor: '#ffffff',
              border: '1px solid #e8e8e8',
              borderRadius: 24,
              padding: '16px 20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 16,
              cursor: 'pointer',
              outline: 'none',
              transition: 'all 0.25s cubic-bezier(0.4,0,0.2,1)',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = '#d4d4d4'
              e.currentTarget.style.backgroundColor = '#f9f9f9'
              e.currentTarget.style.transform = 'translateY(-2px)'
              e.currentTarget.style.boxShadow = '0 10px 25px -5px rgba(0,0,0,0.4)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = '#e8e8e8'
              e.currentTarget.style.backgroundColor = '#ffffff'
              e.currentTarget.style.transform = 'translateY(0)'
              e.currentTarget.style.boxShadow = 'none'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, minWidth: 0 }}>
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 16,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                  backgroundColor: c.iconBg,
                  border: `1.5px solid ${c.iconBorder}`,
                  color: c.iconColor,
                  fontSize: c.key === 'parking' ? 22 : 24,
                  fontWeight: 700,
                }}
              >
                {c.icon}
              </div>
              <div style={{ minWidth: 0 }}>
                <h2 style={{ fontSize: 16, fontWeight: 700, color: '#111', letterSpacing: '-0.02em', lineHeight: 1.3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {c.title}
                </h2>
                <p style={{ fontSize: 12, color: '#6b7280', fontWeight: 400, letterSpacing: '0.02em', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {c.subtitle}
                </p>
              </div>
            </div>
            <button
              aria-label={`Ver ${c.title}`}
              style={{
                width: 32,
                height: 32,
                borderRadius: 9999,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                border: '1px solid #e8e8e8',
                backgroundColor: 'transparent',
                color: '#6b7280',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = '#d4d4d4'
                e.currentTarget.style.backgroundColor = '#f3f4f6'
                e.currentTarget.style.color = '#111'
                e.currentTarget.style.transform = 'translateX(2px)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = '#e8e8e8'
                e.currentTarget.style.backgroundColor = 'transparent'
                e.currentTarget.style.color = '#6b7280'
                e.currentTarget.style.transform = 'translateX(0)'
              }}
            >
              →
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
