import { useState, useEffect, useRef } from "react";
import QRCode from "qrcode";
import { crearPago, createEntrada, obtenerPago, readSession } from "../api/client";
import { renderEntranceQr } from "../hooks/useEntradaQr";

function formatPrecio(precio) {
  const n = Number(precio ?? 0);
  if (!n) return "Gratuita";
  return `$ ${n.toLocaleString("es-AR", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

// Medios de pago reales que acepta el checkout de Mercado Pago (dinero real).
const PAYMENT_METHODS = ["Visa", "Mastercard", "Amex", "Dinero en cuenta", "Transferencia", "Efectivo"];

const MP_BLUE = "#009ee3";
// Mensaje unico cuando el backend rechaza la operacion por token vencido.
const SESION_EXPIRADA =
  "Tu sesión expiró. Volvé a iniciar sesión para poder pagar.";

function CardIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="20" height="20" aria-hidden="true">
      <rect x="2.5" y="5" width="19" height="14" rx="3" />
      <path d="M2.5 9.5h19" />
      <path d="M6 14.5h4" />
    </svg>
  );
}

function MpSpinner() {
  return (
    <span
      aria-hidden="true"
      style={{
        display: "inline-block",
        width: 26,
        height: 26,
        border: "3px solid rgba(255,255,255,0.25)",
        borderTopColor: "#fff",
        borderRadius: "50%",
        animation: "checkout-modal-spin 0.8s linear infinite",
      }}
    />
  );
}

export default function CheckoutModal({ open, onClose, onBack, evento, item, onPay }) {
  const resolvedItem = item || (evento ? { nombre: evento.nombre, precio: evento.precio } : null);
  const precio = Number(resolvedItem?.precio || 0);
  const esGratuita = Boolean(evento) && !(precio > 0);
  // Los organizadores administran eventos: no compran entradas.
  const esOrganizador = readSession()?.user?.rol === "organizer";
  const compraBloqueada = esOrganizador && Boolean(evento) && !esGratuita;

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [qr, setQr] = useState(null);
  const [payQr, setPayQr] = useState(null);
  const [qrBusy, setQrBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState("");
  const [toastVisible, setToastVisible] = useState(false);
  const [waitingPaymentId, setWaitingPaymentId] = useState(null);
  // Muestra la pantalla "Esperando la confirmación de Mercado Pago…".
  // Es independiente de waitingPaymentId para poder volver a los medios de
  // pago sin frenar el polling del pago que quedo abierto.
  const [mostrarEspera, setMostrarEspera] = useState(false);
  // Link del checkout de Mercado Pago del pago en curso (para reabrirlo si el
  // comprador cerro la pestaña mientras espera la confirmacion).
  const [pagoInitPoint, setPagoInitPoint] = useState(null);
  // Un solo pago/preferencia por sesion del modal: lo comparten el boton de
  // Mercado Pago, el de QR y la comprobacion inicial de "ya pagado", para no
  // crear pagos/preferencias duplicadas en Mercado Pago.
  const pagoAbiertoRef = useRef(null);

  const showToast = (msg) => {
    setToast(msg);
    setToastVisible(true);
    setTimeout(() => setToastVisible(false), 3500);
  };

  useEffect(() => {
    if (!open) {
      setBusy(false);
      setError("");
      setQr(null);
      setPayQr(null);
      setQrBusy(false);
      setCopied(false);
      setToast("");
      setToastVisible(false);
      setWaitingPaymentId(null);
      setMostrarEspera(false);
      setPagoInitPoint(null);
      pagoAbiertoRef.current = null;
    }
  }, [open]);

  // Inicia (o reutiliza) el pago contra el backend, que crea la preferencia
  // real en Mercado Pago y devuelve el link del checkout.
  const startPago = async () => {
    if (pagoAbiertoRef.current) return pagoAbiertoRef.current;
    const data = onPay ? await onPay() : await crearPago(evento.id);
    if (data?.yaPagado) return data;
    if (data?.pagoId) {
      pagoAbiertoRef.current = data;
      if (data.initPoint) setPagoInitPoint(data.initPoint);
    }
    return data;
  };

  // Si es un item pago, verificar al abrir el modal si el usuario ya lo pago
  // (o si acaba de aprobar el pago en Mercado Pago) para mostrar su entrada QR directamente.
  useEffect(() => {
    if (!open || !evento?.id || esGratuita || onPay || compraBloqueada) return;
    let cancelled = false;
    (async () => {
      try {
        const data = await startPago();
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
  }, [open, evento?.id, esGratuita, onPay, compraBloqueada]);

  // Mientras hay un pago abierto en otra pestaña, hacer polling contra el backend
  // (que consulta Mercado Pago) para detectar apenas se apruebe y mostrar el QR.
  useEffect(() => {
    if (!open || !waitingPaymentId || qr) return;
    let cancelled = false;
    const interval = setInterval(async () => {
      try {
        const data = await obtenerPago(waitingPaymentId);
        if (cancelled) return;
        if (data?.pago?.estado === "aprobado") {
          clearInterval(interval);
          setWaitingPaymentId(null);
          setMostrarEspera(false);
          setPayQr(null);
          setPagoInitPoint(null);
          // Limpiar el pago memoizado: ya se concreto, cualquier accion
          // posterior debe volver a consultar al backend (devuelve yaPagado).
          pagoAbiertoRef.current = null;
          if (data?.entrada?.token) {
            const { url, qrDataUrl } = await renderEntranceQr(data.entrada.token);
            if (!cancelled) {
              setQr({ entrada: data.entrada, url, qr: qrDataUrl });
              showToast("¡Pago aprobado en Mercado Pago! Entrada generada.");
            }
          } else {
            showToast("¡Pago aprobado en Mercado Pago!");
          }
        } else if (data?.pago?.estado === "rechazado") {
          clearInterval(interval);
          setWaitingPaymentId(null);
          setMostrarEspera(false);
          setPayQr(null);
          setPagoInitPoint(null);
          pagoAbiertoRef.current = null;
          setError(data?.pago?.detalle || "El pago fue rechazado por Mercado Pago");
        }
      } catch {
        // ignore polling error: reintenta en el siguiente tick
      }
    }, 3000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [open, waitingPaymentId, qr]);

  if (!open) return null;

  const handleYaPagado = async (data) => {
    setPayQr(null);
    setMostrarEspera(false);
    setWaitingPaymentId(null);
    if (data?.entrada?.token) {
      const { url, qrDataUrl } = await renderEntranceQr(data.entrada.token);
      setQr({ entrada: data.entrada, url, qr: qrDataUrl });
      showToast("¡Tu pago ya fue aprobado! Acá tenés tu entrada QR.");
      return;
    }
    if (data?.initPoint) {
      window.location.assign(data.initPoint);
    }
  };

  // Pago con dinero real: abre el checkout oficial de Mercado Pago en una
  // pestaña aparte (tarjeta, dinero en cuenta, transferencia o efectivo) y
  // este modal queda escuchando para mostrar el QR de la entrada cuando el
  // pago se aprueba.
  const handlePayWithCard = async () => {
    if (busy) return;
    if (compraBloqueada) {
      setError("Los organizadores no pueden comprar entradas");
      return;
    }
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
      const data = await startPago();
      if (data?.yaPagado) {
        await handleYaPagado(data);
        return;
      }
      if (data?.initPoint && data?.preferenceId !== "sandbox") {
        if (data.pagoId) setWaitingPaymentId(data.pagoId);
        setMostrarEspera(true);
        // Sin "noopener": asi window.open devuelve la referencia (con noopener
        // siempre devuelve null y terminabamos navegando fuera de la app),
        // el popup abre bien desde el click y este modal sigue escuchando.
        const popup = window.open(data.initPoint, "_blank");
        if (!popup) {
          // Popup bloqueado: como ultima recurso se navega, y al volver el
          // modal de nuevo detecta el pago ya realizado.
          window.location.assign(data.initPoint);
        } else {
          showToast("Completá el pago en la pestaña de Mercado Pago. Esta ventana se actualiza sola.");
        }
      } else if (data?.initPoint) {
        // Modo sandbox: el backend ya aprobo el pago, ir a la pantalla de exito.
        window.location.assign(data.initPoint);
      } else {
        showToast("Pago iniciado. Seguí las instrucciones para completarlo.");
      }
    } catch (err) {
      setError(
        err?.status === 401
          ? SESION_EXPIRADA
          : err.message || "No se pudo completar la operación",
      );
    } finally {
      setBusy(false);
    }
  };

  // Mismo pago real, pero mostrando un QR del link del checkout para
  // completarlo desde el celular con la camara o la app de Mercado Pago.
  const handlePayWithQr = async () => {
    if (qrBusy || esGratuita) return;
    if (compraBloqueada) {
      setError("Los organizadores no pueden comprar entradas");
      return;
    }
    setQrBusy(true);
    setError("");
    try {
      const data = await startPago();
      if (data?.yaPagado) {
        await handleYaPagado(data);
        return;
      }
      // Algunos medios no exponen un checkout hospedado (por ejemplo un pago
      // local): en ese caso no tiene sentido un QR y seguimos con el flujo
      // normal, sin dejar al usuario con un error sin salida.
      const checkoutUrl = data?.initPoint || data?.sandboxInitPoint || "";
      if (!checkoutUrl) {
        if (data?.pagoId) setWaitingPaymentId(data.pagoId);
        showToast(
          data?.pagoId
            ? "Pago iniciado. Cuando se apruebe, tu entrada QR aparece acá."
            : "Pago iniciado. Seguí las instrucciones para completarlo.",
        );
        return;
      }
      if (data?.preferenceId === "sandbox") {
        window.location.assign(checkoutUrl);
        return;
      }
      let qrDataUrl = "";
      try {
        qrDataUrl = await QRCode.toDataURL(checkoutUrl, {
          width: 480,
          margin: 2,
          errorCorrectionLevel: "M",
          color: { dark: "#000000", light: "#ffffff" },
        });
      } catch {
        // Si el navegador no puede dibujar el QR igual mostramos el link.
      }
      setPayQr({ url: checkoutUrl, qrDataUrl });
      setMostrarEspera(false);
      if (data.pagoId) setWaitingPaymentId(data.pagoId);
      showToast("Escaneá el código con la cámara de tu celular para pagar.");
    } catch (err) {
      setError(
        err?.status === 401
          ? SESION_EXPIRADA
          : err.message || "No se pudo iniciar el pago con QR",
      );
    } finally {
      setQrBusy(false);
    }
  };

  // El QR puede fallar en algunos celulares: dejamos el link visible y
  // copiable para poder completar el pago igual.
  const copyCheckoutLink = async (url) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copiá el link del checkout:", url);
    }
  };

  const esperandoPago = Boolean(waitingPaymentId) && !qr && mostrarEspera;

  // Vuelve a la pantalla de medios de pago. No corta el polling del pago que
  // pudo haber quedado abierto en Mercado Pago: si igual se aprueba, la
  // entrada QR aparece sola. (Antes quedaba el spinner de "esperando" porque
  // el estado de espera seguia activo.)
  const volverAMetodosDePago = () => {
    setPayQr(null);
    setMostrarEspera(false);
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
        <div style={{ display: "flex", flexDirection: "column", gap: 6, alignItems: "center", textAlign: "center" }}>
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label="Volver a la vista previa"
              title="Volver a la vista previa"
              onMouseEnter={(e) => { e.currentTarget.style.background = "#009ee3"; e.currentTarget.style.color = "#fff"; e.currentTarget.style.borderColor = "#009ee3"; }}
               onMouseLeave={(e) => { e.currentTarget.style.background = "#1a1a1c"; e.currentTarget.style.color = "#a3a3a3"; e.currentTarget.style.borderColor = "#333339"; }}
               style={{ alignSelf: "flex-start", background: "#1a1a1c", border: "1px solid #333339", color: "#a3a3a3", cursor: "pointer", fontSize: 32, fontWeight: 900, padding: "4px 10px", marginBottom: 4, borderRadius: 12, lineHeight: 1, transition: "all 0.2s" }}
            >
              ←
            </button>
          )}
          <h1 style={{ fontSize: 20, fontWeight: 600, letterSpacing: "-0.01em", color: "#e5e5e5", margin: 0 }}>Elegí un medio de pago</h1>
          {resolvedItem && (
            <div style={{ fontSize: 18, color: "#d4d4d4", marginTop: 4, lineHeight: 1.35 }}>
              {resolvedItem.nombre} — <b style={{ color: "#e5e5e5", fontWeight: 600 }}>{formatPrecio(precio)}</b>
            </div>
          )}
        </div>

        {qr ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
            <p style={{ color: "#4ade80", fontSize: 14, fontWeight: 600, margin: 0 }}>¡Ya pagaste esta entrada!</p>
            <img src={qr.qr} alt="QR" style={{ width: 160, height: 160, borderRadius: 12, background: "#fff", padding: 8 }} />
            <button className="btn-pay" onClick={() => { const path = qr.entrada?.token ? `/entrada/${qr.entrada.token}` : qr.url; window.location.assign(path); }} style={{ width: "100%", background: "#fff", color: "#000", border: "none", borderRadius: 12, padding: 16, fontSize: 14, fontWeight: 600, cursor: "pointer" }}>
              Ver mi entrada
            </button>
          </div>
        ) : payQr ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
            <button
              onClick={volverAMetodosDePago}
              onMouseEnter={(e) => { e.currentTarget.style.background = "#009ee3"; e.currentTarget.style.color = "#fff"; e.currentTarget.style.borderColor = "#009ee3"; }}
               onMouseLeave={(e) => { e.currentTarget.style.background = "#1a1a1c"; e.currentTarget.style.color = "#a3a3a3"; e.currentTarget.style.borderColor = "#333339"; }}
               style={{ alignSelf: "flex-start", background: "#1a1a1c", border: "1px solid #333339", color: "#a3a3a3", cursor: "pointer", fontSize: 32, fontWeight: 900, padding: "4px 10px", borderRadius: 12, lineHeight: 1, transition: "all 0.2s" }}
              aria-label="Volver"
            >
              ←
            </button>
            {payQr.qrDataUrl ? (
              <img src={payQr.qrDataUrl} alt="QR para pagar" style={{ width: 220, height: 220, borderRadius: 12, background: "#fff", padding: 8 }} />
            ) : null}
            <p style={{ fontSize: 12.5, color: "#a3a3a3", textAlign: "center", margin: 0 }}>
              {payQr.qrDataUrl
                ? "Escaneá este código con la cámara de tu celular o desde la app de Mercado Pago para completar el pago. Esta ventana se actualiza sola cuando se apruebe."
                : "Abrí el checkout de Mercado Pago con el link de abajo para completar el pago. Esta ventana se actualiza sola cuando se apruebe."}
            </p>
            <button
              type="button"
              onClick={() => copyCheckoutLink(payQr.url)}
              style={{ width: "100%", padding: "10px 16px", background: "#1a1a1c", color: "#fff", fontWeight: 500, fontSize: 12.5, borderRadius: 14, border: "1px solid #333339", cursor: "pointer" }}
            >
              {copied ? "¡Link copiado!" : "¿No escanea? Copiar link de pago"}
            </button>
            <a
              href={payQr.url}
              target="_blank"
              rel="noreferrer"
              style={{ fontSize: 12, color: MP_BLUE, textDecoration: "underline" }}
            >
              Abrir el checkout en este navegador
            </a>
            <button
              onClick={volverAMetodosDePago}
              style={{ width: "100%", padding: "12px 16px", background: "transparent", color: "#fff", fontWeight: 500, fontSize: 13, borderRadius: 14, border: "1px solid #333339", cursor: "pointer" }}
            >
              Cancelar y elegir otro medio
            </button>
          </div>
        ) : esperandoPago ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12, padding: "6px 0" }}>
            <MpSpinner />
            <p style={{ fontSize: 14, fontWeight: 600, color: "#e5e5e5", margin: 0, textAlign: "center" }}>Esperando la confirmación de Mercado Pago…</p>
            <p style={{ fontSize: 12.5, color: "#a3a3a3", textAlign: "center", margin: 0 }}>
              Completá el pago en la pestaña abierta. Cuando se apruebe, tu entrada QR aparece acá automáticamente.
            </p>
            {pagoInitPoint && (
              <button
                type="button"
                onClick={() => window.open(pagoInitPoint, "_blank")}
                style={{ background: "transparent", border: "1px solid #333339", color: "#fff", borderRadius: 14, padding: "10px 16px", fontSize: 13, fontWeight: 500, cursor: "pointer" }}
              >
                Volver a abrir Mercado Pago ↗
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setWaitingPaymentId(null);
                setMostrarEspera(false);
              }}
              style={{
                width: "100%",
                marginTop: 4,
                padding: "14px 20px",
                background: "#1a1a1c",
                color: "#fff",
                border: "1px solid #333339",
                borderRadius: 16,
                fontSize: 15,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Elegir otro medio de pago
            </button>
          </div>
        ) : compraBloqueada ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "center", textAlign: "center", padding: "6px 0" }}>
            <p style={{ fontSize: 14, fontWeight: 600, color: "#e5e5e5", margin: 0 }}>
              Los organizadores no pueden comprar entradas
            </p>
            <p style={{ fontSize: 12.5, color: "#a3a3a3", margin: 0 }}>
              Desde el panel podés crear y modificar tus eventos. Para participar de
              este evento, pedile la entrada a un participante.
            </p>
            <button
              type="button"
              onClick={onClose}
              style={{ width: "100%", padding: "12px 16px", background: "transparent", color: "#fff", fontWeight: 500, fontSize: 13, borderRadius: 14, border: "1px solid #333339", cursor: "pointer", marginTop: 4 }}
            >
              Cerrar
            </button>
          </div>
        ) : (
          <>
            {/* Pago con dinero real via Mercado Pago */}
            <button
              type="button"
              onClick={handlePayWithCard}
              disabled={busy}
              style={{
                width: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 10,
                padding: "16px 20px",
                background: MP_BLUE,
                color: "#fff",
                fontWeight: 700,
                fontSize: 15,
                borderRadius: 16,
                border: "none",
                cursor: busy ? "default" : "pointer",
                opacity: busy ? 0.6 : 1,
              }}
            >
              <CardIcon />
              {busy ? "Procesando..." : esGratuita ? "Obtener entrada gratuita" : "Pagar con Mercado Pago"}
            </button>

            {!esGratuita && (
              <>
                {/* Divider */}
                <div style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "center", margin: "2px 0" }}>
                  <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center" }}>
                    <div style={{ width: "100%", borderTop: "1px solid #242427" }} />
                  </div>
                  <span style={{ position: "relative", padding: "0 16px", background: "#121212", fontSize: 12, color: "#a3a3a3", fontWeight: 500 }}>O pagá con código QR</span>
                </div>

                <button
                  type="button"
                  onClick={handlePayWithQr}
                  disabled={qrBusy}
                  style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "14px 20px", background: "#1a1a1c", color: "#fff", fontWeight: 600, fontSize: 14, borderRadius: 16, border: "1px solid #28282b", cursor: qrBusy ? "default" : "pointer", opacity: qrBusy ? 0.6 : 1 }}
                >
                  <svg viewBox="0 0 24 24" fill="currentColor" width="18" height="18" aria-hidden="true">
                    <path d="M3 3h8v8H3V3zm2 2v4h4V5H5zm8-2h8v8h-8V3zm2 2v4h4V5h-4zM3 13h8v8H3v-8zm2 2v4h4v-4H5zm8-2h3v3h-3v-3zm5 0h3v3h-3v-3zm-5 5h3v3h-3v-3zm5 0h3v3h-3v-3z" />
                  </svg>
                  {qrBusy ? "Generando QR..." : "Pagar con QR"}
                </button>
              </>
            )}

            {/* Pago con dinero real procesado de forma segura por Mercado Pago. Al aprobarse el pago, tu entrada QR se emite automáticamente. */}
          </>
        )}

        {error && <p style={{ color: "#ff6b6b", fontSize: 13, margin: 0 }}>{error}</p>}

        <button
          onClick={onClose}
          style={{ position: "absolute", top: 20, right: 20, background: "none", border: "none", color: "#a3a3a3", cursor: "pointer", fontSize: 20 }}
          aria-label="Cerrar"
        >
          ×
        </button>
      </div>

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

if (typeof document !== "undefined" && !document.getElementById("checkout-modal-spin-kf")) {
  const style = document.createElement("style");
  style.id = "checkout-modal-spin-kf";
  style.textContent = "@keyframes checkout-modal-spin { to { transform: rotate(360deg); } }";
  document.head.appendChild(style);
}
