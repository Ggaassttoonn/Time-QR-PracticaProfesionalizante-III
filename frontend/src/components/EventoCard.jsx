export default function EventoCard({ evento }) {
  return (
    <figure className="evento-card">
      <img src={evento.img} alt={evento.name} />
      <figcaption>
        <span className="evento-tag">{evento.tag}</span>
        <strong>{evento.name}</strong>
        <span className="evento-date">{evento.date}</span>
      </figcaption>
    </figure>
  )
}