import { useEffect, useMemo, useRef, useState } from 'react'
import './styles/command-palette.css'

export default function CommandPalette({ open, onClose, commands }) {
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState(0)
  const inputRef = useRef(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return commands
    return commands.filter(
      (c) =>
        c.label.toLowerCase().includes(q) ||
        (c.keywords && c.keywords.join(' ').toLowerCase().includes(q)) ||
        (c.desc && c.desc.toLowerCase().includes(q))
    )
  }, [commands, query])

  useEffect(() => {
    if (open) {
      // oxlint-disable-next-line react/set-state-in-effect
      setQuery('')
      // oxlint-disable-next-line react/set-state-in-effect
      setIndex(0)
      const t = setTimeout(() => inputRef.current?.focus(), 20)
      return () => clearTimeout(t)
    }
  }, [open])

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect
    setIndex(0)
  }, [query])

  function handleKeyDown(e) {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setIndex((i) => Math.min(i + 1, filtered.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setIndex((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const cmd = filtered[index]
      if (cmd) {
        cmd.action()
        onClose()
      }
    } else if (e.key === 'Escape') {
      onClose()
    }
  }

  if (!open) return null

  return (
    <div className="cmd-overlay" onClick={onClose} aria-modal="true" role="dialog" aria-label="Command palette">
      <div className="cmd-panel" onClick={(e) => e.stopPropagation()} onKeyDown={handleKeyDown}>
        <div className="cmd-search">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <line x1="16.5" y1="16.5" x2="21" y2="21" />
          </svg>
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar comando… (ej: panel, tema, generar)"
            aria-label="Buscar comando"
          />
          <kbd>ESC</kbd>
        </div>

        <ul className="cmd-list" role="listbox">
          {filtered.length === 0 ? (
            <li className="cmd-empty">Sin resultados</li>
          ) : (
            filtered.map((cmd, i) => (
              <li
                key={cmd.id}
                role="option"
                aria-selected={i === index}
                className={`cmd-item${i === index ? ' active' : ''}`}
                onMouseEnter={() => setIndex(i)}
                onClick={() => {
                  cmd.action()
                  onClose()
                }}
              >
                <span className="cmd-icon" aria-hidden="true">
                  {cmd.icon}
                </span>
                <span className="cmd-text">
                  <span className="cmd-label">{cmd.label}</span>
                  {cmd.desc && <span className="cmd-desc">{cmd.desc}</span>}
                </span>
                {cmd.hotkey && <span className="cmd-hotkey">{cmd.hotkey}</span>}
              </li>
            ))
          )}
        </ul>

        <div className="cmd-footer">
          <span>
            <kbd>↑↓</kbd> navegar
          </span>
          <span>
            <kbd>↵</kbd> ejecutar
          </span>
          <span>
            <kbd>Esc</kbd> cerrar
          </span>
        </div>
      </div>
    </div>
  )
}
