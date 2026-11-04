import { useState, useEffect } from "react";
import { crearPago, createEntrada } from "../api/client";
import { renderEntranceQr } from "../hooks/useEntradaQr";

function formatPrecio(precio) {
  const n = Number(precio ?? 0);
  if (!n) return "Gratuita";
  return `$ ${n.toLocaleString("es-AR", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

const CARDS = [
  { brand: "mastercard", last4: "2234", name: "IDRIS BOLAJI", expiry: "07/28", gradient: "linear-gradient(135deg, #2c2c2e, #202022, #18181a)", border: "#333336" },
  { brand: "visa", last4: "8891", name: "IDRIS BOLAJI", expiry: "11/26", gradient: "linear-gradient(135deg, #1a2332, #141b26, #0f141c)", border: "#283548" },
];

const MP_PUBLIC_KEY = import.meta.env.VITE_MP_PUBLIC_KEY || "";

export default function CheckoutModal({ open, onClose, evento, item, onPay }) {
  const resolvedItem = item || (evento ? { nombre: evento.nombre, precio: evento.precio } : null);
  const precio = Number(resolvedItem?.precio || 0);
  const esGratuita = Boolean(evento) && !(precio > 0);

  const [currentCard, setCurrentCard] = useState(0);
  const [addCardOpen, setAddCardOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [qr, setQr] = useState(null);
  const [toast, setToast] = useState("");
  const [toastVisible, setToastVisible] = useState(false);
  const [waitingPaymentId, setWaitingPaymentId] = useState(null);

  useEffect(() => {
    if (open && typeof window !== "undefined" && window.MercadoPago && MP_PUBLIC_KEY) {
      try {
        window.__mp = window.__mp || new window.MercadoPago(MP_PUBLIC_KEY, { locale: "es-AR" });
      } catch {
        // ignore sdk init error
      }
    }
    if (!open) {
      setBusy(false);
      setError("");
      setQr(null);
      setAddCardOpen(false);
      setToast("");
      setToastVisible(false);
      setCurrentCard(0);
      setWaitingPaymentId(null);
    }
  }, [open]);

  // Si es un evento pago, verificar al abrir el modal si el usuario ya lo pagó
  // (o si acaba de aprobar el pago en Mercado Pago) para mostrar su entrada QR directamente.
  useEffect(() => {
    if (!open || !evento?.id || esGratuita || onPay) return;
    let cancelled = false;
    (async () => {
      try {
        const data = await crearPago(evento.id);
        if (cancelled) return;
        if (data?.yaPagado && data?.entrada?.token) {
          const { url, qrDataUrl } = await renderEntranceQr(data.entrada.token);
          if (!cancelled) {
            setQr({ entrada: data.entrada, url, qr: qrDataUrl });
            showToast("¡Pago confirmado! Aquí tenés tu entrada QR.");
          }
        }
      } catch {
        // Si falla la comprobación previa, dejamos que el usuario toque el botón normalmente.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, evento?.id, esGratuita, onPay]);

  // Mientras hay un pago abierto en otra pestaña, hacer polling contra el backend
  // para detectar apenas se apruebe en Mercado Pago y mostrar el QR automáticamente.
  useEffect(() => {
    if (!open || !waitingPaymentId || qr) return;
    let cancelled = false;
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/pagos/${waitingPaymentId}`, {
          headers: {
            Authorization: `Bearer ${JSON.parse(localStorage.getItem("timeqr_session") || "{}")?.token || ""}`,
          },
        });
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled) return;
        if (data?.pago?.estado === "aprobado") {
          clearInterval(interval);
          setWaitingPaymentId(null);
          if (data?.entrada?.token) {
            const { url, qrDataUrl } = await renderEntranceQr(data.entrada.token);
            if (!cancelled) {
              setQr({ entrada: data.entrada, url, qr: qrDataUrl });
              showToast("¡Pago aprobado en Mercado Pago! Entrada generada.");
            }
          } else {
            showToast("¡Pago aprobado en Mercado Pago!");
          }
        }
      } catch {
        // ignore polling error
      }
    }, 3000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [open, waitingPaymentId, qr]);

  if (!open) return null;

  const showToast = (msg) => {
    setToast(msg);
    setToastVisible(true);
    setTimeout(() => setToastVisible(false), 3500);
  };

  const handlePayWithCard = async () => {
    if (busy) return;
    if (esGratuita) {
      setBusy(true);
      try {
        const { entrada } = await createEntrada(evento.id);
        const { url, qrDataUrl } = await renderEntranceQr(entrada.token);
        setQr({ entrada, url, qr: qrDataUrl });
      } catch (err) {
        setError(err.message || "No se pudo completar la operación");
      } finally {
        setBusy(false);
      }
      return;
    }
    setBusy(true);
    setError("");
    try {
      const data = onPay ? await onPay() : await crearPago(evento.id);
      if (data?.yaPagado) {
        if (data?.entrada?.token) {
          const { url, qrDataUrl } = await renderEntranceQr(data.entrada.token);
          setQr({ entrada: data.entrada, url, qr: qrDataUrl });
          showToast("¡Tu pago ya fue aprobado! Acá tenés tu entrada QR.");
          return;
        }
        if (data?.initPoint) {
          window.location.assign(data.initPoint);
          return;
        }
      }
      const last4 = CARDS[currentCard].last4;
      if (data?.preferenceId && data.preferenceId !== "sandbox") {
        if (data.pagoId) setWaitingPaymentId(data.pagoId);
        if (data.initPoint) {
          const popup = window.open(data.initPoint, "_blank", "noopener,noreferrer");
          if (!popup) window.location.assign(data.initPoint);
          else showToast("Completá el pago en la pestaña de Mercado Pago. Esta ventana se actualizará sola.");
        } else {
          showToast(`Pago iniciado con la tarjeta terminada en ${last4}`);
        }
      } else if (data?.initPoint) {
        window.location.assign(data.initPoint);
      } else {
        showToast(`Pago realizado exitosamente con la tarjeta terminada en •••• ${last4}`);
      }
    } catch (err) {
      setError(err.message || "No se pudo completar la operación");
    } finally {
      setBusy(false);
    }
  };

  const handleExpress = (method) => showToast(`Iniciando pago rápido con ${method}...`);
  const handleNewCardSubmit = (e) => {
    e.preventDefault();
    setAddCardOpen(false);
    showToast("Nueva tarjeta guardada con éxito.");
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
      style={{ backgroundColor: "rgba(0,0,0,0.7)" }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 420,
          background: "#121212",
          border: "1px solid #222224",
          borderRadius: 32,
          padding: 28,
          color: "#fff",
          display: "flex",
          flexDirection: "column",
          gap: 24,
          position: "relative",
          zIndex: 10,
        }}
      >
        {/* Header */}
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.1em", color: "#a3a3a3", textTransform: "uppercase" }}>CHECKOUT</span>
          <h1 style={{ fontSize: 20, fontWeight: 600, letterSpacing: "-0.01em", color: "#e5e5e5", margin: 0 }}>Choose a payment method</h1>
          {resolvedItem && (
            <div style={{ fontSize: 13, color: "#a3a3a3", marginTop: 4 }}>
              {resolvedItem.nombre} — {formatPrecio(precio)}
            </div>
          )}
        </div>

        {/* Express */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <button
            type="button"
            onClick={() => handleExpress("Apple Pay")}
            style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "14px 16px", background: "#1a1a1c", border: "1px solid #28282b", borderRadius: 16, color: "#fff", fontWeight: 500, cursor: "pointer" }}
          >
            <span style={{ fontSize: 18 }}></span>
            <span style={{ fontWeight: 600, letterSpacing: "-0.02em", fontSize: 16 }}>Pay</span>
          </button>
          <button
            type="button"
            onClick={() => handleExpress("PayPal")}
            style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "14px 16px", background: "#1a1a1c", border: "1px solid #28282b", borderRadius: 16, color: "#fff", fontWeight: 700, fontStyle: "italic", letterSpacing: "-0.03em", fontSize: 18, cursor: "pointer" }}
          >
            PayPal
          </button>
        </div>

        {/* Divider */}
        <div style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "center", margin: "2px 0" }}>
          <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center" }}>
            <div style={{ width: "100%", borderTop: "1px solid #242427" }} />
          </div>
          <span style={{ position: "relative", padding: "0 16px", background: "#121212", fontSize: 12, color: "#a3a3a3", fontWeight: 500 }}>Or pay with card</span>
        </div>

        {/* Saved cards */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 12 }}>
            <span style={{ fontWeight: 700, letterSpacing: "0.08em", color: "#a3a3a3", textTransform: "uppercase", fontSize: 11 }}>2 SAVED CARDS</span>
            <button onClick={() => setAddCardOpen(true)} style={{ color: "#a3a3a3", background: "none", border: "none", cursor: "pointer", fontWeight: 500, display: "flex", alignItems: "center", gap: 4 }}>
              + Add new card
            </button>
          </div>

          <div style={{ overflow: "hidden", borderRadius: 16 }}>
            <div style={{ display: "flex", transition: "transform 0.5s ease", transform: `translateX(-${currentCard * 100}%)` }}>
              {CARDS.map((card, idx) => (
                <div key={idx} style={{ width: "100%", flexShrink: 0 }}>
                  <div style={{ background: card.gradient, border: `1px solid ${card.border}`, borderRadius: 16, padding: 24, height: 192, display: "flex", flexDirection: "column", justifyContent: "space-between", boxShadow: "0 10px 30px -10px rgba(0,0,0,0.7)" }}>
                    <div style={{ display: "flex", justifyContent: "flex-end" }}>
                      {card.brand === "mastercard" ? (
                        <div style={{ display: "flex" }}>
                          <div style={{ width: 28, height: 28, borderRadius: "50%", background: "rgba(235,0,27,0.9)" }} />
                          <div style={{ width: 28, height: 28, borderRadius: "50%", background: "rgba(247,158,27,0.9)", marginLeft: -8, mixBlendMode: "screen" }} />
                        </div>
                      ) : (
                        <span style={{ fontSize: 20, fontWeight: 800, fontStyle: "italic", letterSpacing: "-0.03em", color: "#60a5fa" }}>VISA</span>
                      )}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "auto 0" }}>
                      <span style={{ color: "#d4d4d4", fontSize: 18, letterSpacing: "0.2em", fontFamily: "monospace" }}>•••• •••• ••••</span>
                      <span style={{ color: "#e5e5e5", fontSize: 16, fontFamily: "monospace" }}>{card.last4}</span>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", color: "#d4d4d4" }}>
                      <div>
                        <span style={{ display: "block", fontSize: 9, letterSpacing: "0.1em", color: "#a3a3a3", fontWeight: 600, textTransform: "uppercase" }}>NAME</span>
                        <span style={{ fontSize: 12, fontWeight: 600, letterSpacing: "0.08em", color: "#e5e5e5" }}>{card.name}</span>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <span style={{ display: "block", fontSize: 9, letterSpacing: "0.1em", color: "#a3a3a3", fontWeight: 600, textTransform: "uppercase" }}>EXPIRE</span>
                        <span style={{ fontSize: 12, fontWeight: 600, letterSpacing: "0.08em", color: "#e5e5e5", fontFamily: "monospace" }}>{card.expiry}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "center", gap: 8, marginTop: 4 }}>
            {[0, 1].map((i) => (
              <button
                key={i}
                onClick={() => setCurrentCard(i)}
                aria-label={`Card ${i + 1}`}
                style={{ width: 8, height: 8, borderRadius: "50%", border: "none", cursor: "pointer", background: i === currentCard ? "#fff" : "#525252", transition: "all 0.3s" }}
              />
            ))}
          </div>
        </div>

        {error && <p style={{ color: "#ff6b6b", fontSize: 13 }}>{error}</p>}

        {qr ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
            <img src={qr.qr} alt="QR" style={{ width: 160, height: 160, borderRadius: 12, background: "#fff", padding: 8 }} />
            <button className="btn-pay" onClick={() => { const path = qr.entrada?.token ? `/entrada/${qr.entrada.token}` : qr.url; window.location.assign(path); }} style={{ width: "100%", background: "#fff", color: "#000", border: "none", borderRadius: 12, padding: 16, fontSize: 14, fontWeight: 600, cursor: "pointer" }}>
              Ver mi entrada
            </button>
          </div>
        ) : (
          <button
            onClick={handlePayWithCard}
            disabled={busy}
            style={{ width: "100%", padding: "16px 20px", background: "#fff", color: "#0a0a0a", fontWeight: 600, fontSize: 14, borderRadius: 16, border: "none", cursor: busy ? "default" : "pointer", opacity: busy ? 0.6 : 1, marginTop: 4 }}
          >
            {busy ? "Procesando..." : "Pay with card"}
          </button>
        )}

        <button
          onClick={onClose}
          style={{ position: "absolute", top: 20, right: 20, background: "none", border: "none", color: "#a3a3a3", cursor: "pointer", fontSize: 20 }}
          aria-label="Cerrar"
        >
          ×
        </button>
      </div>

      {/* Add card modal */}
      {addCardOpen && (
        <div
          onClick={() => setAddCardOpen(false)}
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.8)", backdropFilter: "blur(4px)", zIndex: 60, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ background: "#18181a", border: "1px solid #2a2a2e", width: "100%", maxWidth: 360, borderRadius: 24, padding: 24, color: "#fff", display: "flex", flexDirection: "column", gap: 16 }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h3 style={{ fontSize: 16, fontWeight: 600, margin: 0 }}>Añadir nueva tarjeta</h3>
              <button onClick={() => setAddCardOpen(false)} style={{ background: "none", border: "none", color: "#a3a3a3", cursor: "pointer" }}>×</button>
            </div>
            <form onSubmit={handleNewCardSubmit} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <label style={{ fontSize: 11, color: "#a3a3a3", fontWeight: 500 }}>Titular de la tarjeta</label>
                <input required placeholder="IDRIS BOLAJI" style={{ background: "#222226", border: "1px solid #303036", borderRadius: 12, padding: "10px 14px", fontSize: 12, color: "#fff" }} />
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <label style={{ fontSize: 11, color: "#a3a3a3", fontWeight: 500 }}>Número de tarjeta</label>
                <input required placeholder="4000 0000 0000 0000" maxLength={19} style={{ background: "#222226", border: "1px solid #303036", borderRadius: 12, padding: "10px 14px", fontSize: 12, color: "#fff" }} />
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  <label style={{ fontSize: 11, color: "#a3a3a3", fontWeight: 500 }}>Expiración</label>
                  <input required placeholder="MM/YY" maxLength={5} style={{ background: "#222226", border: "1px solid #303036", borderRadius: 12, padding: "10px 14px", fontSize: 12, color: "#fff" }} />
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  <label style={{ fontSize: 11, color: "#a3a3a3", fontWeight: 500 }}>CVC</label>
                  <input required placeholder="123" maxLength={4} type="password" style={{ background: "#222226", border: "1px solid #303036", borderRadius: 12, padding: "10px 14px", fontSize: 12, color: "#fff" }} />
                </div>
              </div>
              <button type="submit" style={{ width: "100%", padding: "12px", background: "#fff", color: "#0a0a0a", fontWeight: 600, fontSize: 12, borderRadius: 12, border: "none", cursor: "pointer", marginTop: 8 }}>
                Guardar tarjeta
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Toast */}
      {toastVisible && (
        <div style={{ position: "fixed", bottom: 24, right: 24, background: "#1e1e22", border: "1px solid #333339", color: "#fff", padding: "12px 20px", borderRadius: 16, boxShadow: "0 10px 30px rgba(0,0,0,0.5)", transform: "translateY(0)", opacity: 1, transition: "all 0.3s", zIndex: 70, display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 24, height: 24, borderRadius: "50%", background: "rgba(34,197,94,0.2)", color: "#4ade80", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12 }}>✓</div>
          <span style={{ fontSize: 12, fontWeight: 500 }}>{toast}</span>
        </div>
      )}
    </div>
  );
}
