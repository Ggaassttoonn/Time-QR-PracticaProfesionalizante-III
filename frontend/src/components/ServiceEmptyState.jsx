// Estado vacío para los servicios de un evento (catering y estacionamiento).
export default function ServiceEmptyState({ title, message }) {
  return (
    <div className="service-empty" role="status" aria-live="polite">
      <p className="service-empty__text">
        {title && <strong>{title}</strong>}
        {message}
      </p>
    </div>
  )
}
