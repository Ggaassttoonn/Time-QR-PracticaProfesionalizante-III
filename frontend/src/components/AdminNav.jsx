export function Icon({ d }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}

export default function AdminNav({ items, onNavigate, actions }) {
  return (
    <nav className="dash-nav glass-nav" aria-label="Navegación">
      <div className="dash-nav-inner">
        <div className="dash-nav-links">
          {items.map((item) => (
            <a
              key={item.label}
              className={`dash-link${item.active ? ' active' : ''}`}
              href={item.href}
              onClick={(e) => {
                if (item.href.startsWith('#')) {
                  e.preventDefault()
                  if (item.href === '#') return
                  document.querySelector(item.href)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                  return
                }
                if (item.href.startsWith('/')) {
                  e.preventDefault()
                  onNavigate?.(item.href)
                  const hashIndex = item.href.indexOf('#')
                  if (hashIndex !== -1) {
                    const hash = item.href.slice(hashIndex)
                    window.setTimeout(() => {
                      document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                    }, 200)
                  }
                }
              }}
            >
              <Icon d={item.d} />
              {item.label}
            </a>
          ))}
        </div>
        <div className="dash-nav-actions">{actions}</div>
      </div>
    </nav>
  )
}