import './styles/eventoCard.css'

export default function EventoCard({ evento }) {
  const slug = evento?.slug ?? evento?.id ?? ''
  const img = evento?.img ?? evento?.imagen_url ?? ''
  const title = evento?.name ?? evento?.nombre ?? ''
  const location = evento?.tag ?? evento?.lugar ?? ''
  const meta = evento?.date ?? evento?.fecha ?? ''
  const price = evento?.price ?? evento?.precio ?? '0'
  const video = evento?.video ?? ''

  return (
    <a
      href={`/eventos/${slug}`}
      className="yatch-card group"
      data-id={evento?.id}
    >
      <div className="yatch-card-media">
        <picture>
          <source srcSet={img} type="image/avif" />
          <source srcSet={img} type="image/webp" />
          <img
            src={img}
            alt={title}
            className="yacht-card-image"
            loading="lazy"
            decoding="async"
          />
        </picture>
        {video && (
          <video
            className="yatch-card-video"
            src={video}
            muted
            loop
            playsInline
            preload="none"
          />
        )}
      </div>

      <div className="yatch-card-overlay">
        <button
          type="button"
          className="yacht-fav-btn"
          aria-label="Add to Favorites"
          onClick={(e) => e.preventDefault()}
        >
          <span className="yacht-fav-icon">♥</span>
          <span className="yacht-fav-text">Add to Favorites</span>
        </button>

        <div className="yatch-card-bottom">
          <div className="yatch-card-info">
            <div className="yatch-card-location">
              <img
                src="/img/flags/hr.svg"
                alt=""
                width="24"
                height="24"
                className="yatch-card-flag"
              />
              <span>{location}</span>
            </div>
            <p className="yatch-card-title">
              <b>{title}</b>
            </p>
            <p className="yatch-card-meta">{meta}</p>
          </div>

          <div className="yatch-card-price">
            <div className="yatch-card-price-col">
              <span className="yatch-card-from">from</span>
              <p className="yatch-card-price-row">
                <b className="yatch-card-price-main">{price}</b>
                <span className="yatch-card-price-side">
                  <span className="yatch-card-price-currency">€</span>
                  <small className="yatch-card-price-period">/week</small>
                </span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </a>
  )
}