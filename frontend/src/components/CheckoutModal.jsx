import { useState } from "react";
import { createEntrada, crearPago } from "../api/client";
import { renderEntranceQr } from "../hooks/useEntradaQr";

function formatPrecio(precio) {
  const n = Number(precio ?? 0);
  if (!n) return "Gratuita";
  return `$ ${n.toLocaleString("es-AR", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

export default function CheckoutModal({ open, onClose, evento }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [qr, setQr] = useState(null);

  if (!open) return null;

  const precio = Number(evento?.precio || 0);
  const esGratuita = !(precio > 0);

  async function handlePagar() {
    if (!evento?.id || busy) return;
    setBusy(true);
    setError("");
    try {
      if (esGratuita) {
        const { entrada } = await createEntrada(evento.id);
        const { url, qrDataUrl } = await renderEntranceQr(entrada.token);
        setQr({ entrada, url, qr: qrDataUrl });
      } else {
        const { initPoint } = await crearPago(evento.id);
        window.location.assign(initPoint);
      }
    } catch (err) {
      setError(err.message || "No se pudo completar la operación");
      setBusy(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      <div className="checkout-card" onClick={(e) => e.stopPropagation()}>
        <div className="subtitle">CHECKOUT</div>
        <h1 className="title">{evento?.nombre || "Entrada"}</h1>

        <div className="checkout-summary">
          <span>Entrada general</span>
          <b>{formatPrecio(precio)}</b>
        </div>

        {error && <p className="checkout-error">{error}</p>}

        {qr ? (
          <div className="checkout-qr">
            <img src={qr.qr} alt="Código QR de la entrada" />
            <button
              type="button"
              className="btn-pay"
              onClick={() => {
                const path = qr.entrada?.token ? `/entrada/${qr.entrada.token}` : qr.url;
                window.location.assign(path);
              }}
            >
              Ver mi entrada
            </button>
          </div>
        ) : (
          <button className="btn-pay" onClick={handlePagar} disabled={busy}>
            {busy
              ? esGratuita ? "Generando entrada…" : "Redirigiendo a Mercado Pago…"
              : esGratuita ? "Obtener entrada gratuita" : `Pagar ${formatPrecio(precio)} con Mercado Pago`}
          </button>
        )}
      </div>

      <style>{`
        .checkout-card {
          background-color: #161616;
          color: #ffffff;
          width: 380px;
          border-radius: 24px;
          padding: 28px 24px;
          box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.7);
          border: 1px solid #262626;
        }
        .subtitle {
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 1.2px;
          color: #8e8e93;
          text-transform: uppercase;
          margin-bottom: 8px;
        }
        .title {
          font-size: 20px;
          font-weight: 600;
          color: #ffffff;
          margin-bottom: 20px;
        }
        .checkout-summary {
          display: flex;
          justify-content: space-between;
          align-items: center;
          background-color: #0d0d0d;
          border: 1px solid #2a2a2a;
          border-radius: 12px;
          padding: 14px 16px;
          margin-bottom: 20px;
          font-size: 14px;
        }
        .checkout-error {
          color: #ff6b6b;
          font-size: 13px;
          margin-bottom: 12px;
        }
        .checkout-qr {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 14px;
          margin-bottom: 8px;
        }
        .checkout-qr img {
          width: 160px;
          height: 160px;
          border-radius: 12px;
          background: #fff;
          padding: 8px;
        }
        .btn-pay {
          width: 100%;
          background-color: #ffffff;
          color: #000000;
          border: none;
          border-radius: 12px;
          padding: 16px;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: opacity 0.2s;
        }
        .btn-pay:hover {
          opacity: 0.9;
        }
        .btn-pay:disabled {
          opacity: 0.6;
          cursor: default;
        }
      `}</style>
    </div>
  );
}
