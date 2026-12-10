// =============================================================================
// ARCHIVO: frontend/src/components/CheckoutModal.jsx
// FUNCION: Modal de compra y pasarela de pago con Mercado Pago.
// Gestiona entradas gratuitas, pago con tarjeta (Card Payment Brick), tarjetas
// guardadas y checkout con dinero en cuenta de Mercado Pago.
// =============================================================================
import { useState, useEffect, useRef } from "react";
import QRCode from "qrcode";
import { crearCheckoutDineroEnCuenta, crearPago, createEntrada, eliminarTarjeta, listarTarjetas, obtenerPago, procesarPagoTarjeta, readSession } from "../api/client";

function formatPrecio(precio) {
  const n = Number(precio ?? 0);
  if (!n) return "Gratuita";
  return `$ ${n.toLocaleString("es-AR", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

const MP_BLUE = "#009ee3";
// Mensaje unico cuando el backend rechaza la operacion por token vencido.
const SESION_EXPIRADA =
  "Tu sesión expiró. Volvé a iniciar sesión para poder pagar.";

const CARD_BRICK_CONTAINER = "timeqr-card-brick";
const CVV_CONTAINER = "timeqr-saved-card-cvv";

// Motivos de rechazo mas comunes que devuelve Mercado Pago (status_detail).
const RECHAZOS = {
  cc_rejected_insufficient_amount: "La tarjeta no tiene fondos suficientes.",
  cc_rejected_bad_filled_security_code: "El código de seguridad es incorrecto.",
  cc_rejected_bad_filled_date: "La fecha de vencimiento es incorrecta.",
  cc_rejected_bad_filled_card_number: "El número de tarjeta es incorrecto.",
  cc_rejected_bad_filled_other: "Revisá los datos de la tarjeta.",
  cc_rejected_call_for_authorize: "Tenés que autorizar el pago con el banco emisor de la tarjeta.",
  cc_rejected_card_disabled: "La tarjeta está inhabilitada. Comunicate con tu banco.",
  cc_rejected_duplicated_payment: "Ya hiciste un pago por este importe. Si necesitás pagar de nuevo, usá otra tarjeta.",
  cc_rejected_high_risk: "El pago fue rechazado. Probá con otro medio de pago.",
  cc_rejected_max_attempts: "Llegaste al límite de intentos. Probá con otra tarjeta.",
};

function mensajeRechazo(detail) {
  return RECHAZOS[detail] || "El pago fue rechazado. Probá con otra tarjeta.";
}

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
  const userRol = readSession()?.user?.rol;
  const esOrganizador = userRol === "organizer";
  const esAdmin = userRol === "admin";
  const compraBloqueada = esOrganizador && Boolean(evento) && !esGratuita;

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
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
  // Formulario de tarjeta embebido (Card Payment Brick de Mercado Pago): el
  // pago se completa aca mismo, sin abrir la web ni la app de Mercado Pago.
  const [cardForm, setCardForm] = useState(null);
  const [cardReady, setCardReady] = useState(false);
  const submitCardRef = useRef(null);
  // Tarjetas guardadas: los datos viven en Mercado Pago; aca solo llegan la
  // marca y los ultimos 4 digitos. Para pagar se pide igual el codigo de
  // seguridad, en un campo aislado de Mercado Pago (iframe).
  const [tarjetas, setTarjetas] = useState([]);
  const [tarjetaId, setTarjetaId] = useState(null);
  const [pagandoGuardada, setPagandoGuardada] = useState(false);
  const [guardar, setGuardar] = useState(true);
  const guardarRef = useRef(true);
  const mpGuardadaRef = useRef(null);
  // Pago con dinero en cuenta: link del checkout de Mercado Pago abierto en
  // otra pestaña (se guarda para poder reabrirlo mientras se espera).
  const [cuentaUrl, setCuentaUrl] = useState(null);
  const [cuentaBusy, setCuentaBusy] = useState(false);
  // Un solo pago/preferencia por sesion del modal: lo comparten el boton de
  // Mercado Pago, el de QR y la comprobacion inicial de "ya pagado", para no
  // crear pagos/preferencias duplicadas en Mercado Pago.
  const pagoAbiertoRef = useRef(null);

  useEffect(() => {
    guardarRef.current = guardar;
  }, [guardar]);

  const showToast = (msg) => {
    setToast(msg);
    setToastVisible(true);
    setTimeout(() => setToastVisible(false), 3500);
  };

  // Al cerrar el modal se reinicia el estado. Se hace durante el render (patron
  // recomendado por React) en lugar de en un efecto, para no renderizar en cascada.
  const [prevOpen, setPrevOpen] = useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (!open) {
      setBusy(false);
      setError("");
      setPayQr(null);
      setQrBusy(false);
      setCopied(false);
      setToast("");
      setToastVisible(false);
      setWaitingPaymentId(null);
      setMostrarEspera(false);
      setCardForm(null);
      setCardReady(false);
      setTarjetas([]);
      setTarjetaId(null);
      setPagandoGuardada(false);
      setGuardar(true);
      setCuentaUrl(null);
      setCuentaBusy(false);
    }
  }

  useEffect(() => {
    if (!open) pagoAbiertoRef.current = null;
  }, [open]);

  // Inicia (o reutiliza) el pago contra el backend, que crea la preferencia
  // real en Mercado Pago y devuelve el link del checkout.
  const startPago = async () => {
    if (pagoAbiertoRef.current) return pagoAbiertoRef.current;
    const data = onPay ? await onPay() : await crearPago(evento.id);
    if (data?.pagoId) pagoAbiertoRef.current = data;
    return data;
  };

  // Este modal es siempre el de pago: haber pagado antes no muestra la
  // entrada/QR ya comprado (eso vive en la billetera), se puede volver a pagar.

  // Mientras hay un pago sin confirmar (QR o tarjeta en revision), hacer polling contra el backend
  // (que consulta Mercado Pago) para detectar apenas se apruebe y avisar.
  useEffect(() => {
    if (!open || !waitingPaymentId) return;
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
          setCuentaUrl(null);
          // Limpiar el pago memoizado: ya se concreto, una accion posterior
          // inicia un pago nuevo. El modal vuelve a los medios de pago.
          pagoAbiertoRef.current = null;
          showToast("¡Pago aprobado en Mercado Pago! Ya lo tenés en Mis Tickets.");
        } else if (data?.pago?.estado === "rechazado") {
          clearInterval(interval);
          setWaitingPaymentId(null);
          setMostrarEspera(false);
          setPayQr(null);
          setCuentaUrl(null);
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
  }, [open, waitingPaymentId]);

  // Cobra con la tarjeta que tokenizo el formulario embebido. Nunca rechaza
  // la promesa: ante cualquier resultado se desmonta el formulario (el token
  // de la tarjeta es de un solo uso) y se muestra el estado en el modal.
  const submitCard = async (formData) => {
    const pagoId = cardForm?.pagoId;
    if (!pagoId) return;
    setError("");
    try {
      const res = await procesarPagoTarjeta(pagoId, formData);
      const estado = res?.pago?.estado;
      if (estado === "aprobado") {
        window.location.assign(`/checkout/success?pagoId=${pagoId}`);
        return;
      }
      setCardForm(null);
      if (estado === "rechazado") {
        // Ese pago quedo cerrado: el proximo intento crea uno nuevo.
        pagoAbiertoRef.current = null;
        setError(
          res?.mpStatusDetail
            ? mensajeRechazo(res.mpStatusDetail)
            : res?.pago?.detalle || mensajeRechazo(),
        );
        return;
      }
      // Pago en revision: se espera la confirmacion sin salir del sitio.
      setWaitingPaymentId(pagoId);
      setMostrarEspera(true);
    } catch (err) {
      setCardForm(null);
      setError(
        err?.status === 401
          ? SESION_EXPIRADA
          : err.message || "No se pudo procesar el pago con la tarjeta",
      );
    }
  };

  useEffect(() => {
    submitCardRef.current = submitCard;
  });

  // Monta el campo del codigo de seguridad para pagar con una tarjeta guardada.
  useEffect(() => {
    if (!open || !cardForm || cardForm.modo !== "guardada") return;
    let field = null;
    let fallbackTimer = null;
    try {
      const mp = new window.MercadoPago(cardForm.publicKey, { locale: "es-AR" });
      field = mp.fields.create("securityCode", { placeholder: "CVV" });
      field.mount(CVV_CONTAINER);
      mpGuardadaRef.current = mp;
    } catch (err) {
      console.error("[checkout] no se pudo montar el campo de codigo de seguridad:", err);
      // Se aplica fuera del efecto (sin render en cascada) y se cancela si el efecto se limpia antes.
      fallbackTimer = setTimeout(() => {
        setCardForm((prev) => (prev ? { ...prev, modo: "nueva" } : prev));
      }, 0);
    }
    return () => {
      clearTimeout(fallbackTimer);
      mpGuardadaRef.current = null;
      try {
        field?.unmount?.();
      } catch {
        // el campo ya no estaba montado
      }
    };
  }, [open, cardForm]);

  // Monta el formulario de tarjeta de Mercado Pago dentro del modal.
  useEffect(() => {
    if (!open || !cardForm || cardForm.modo !== "nueva") return;
    let cancelled = false;
    let controller = null;
    (async () => {
      setCardReady(false);
      try {
        const mp = new window.MercadoPago(cardForm.publicKey, { locale: "es-AR" });
        const created = await mp.bricks().create("cardPayment", CARD_BRICK_CONTAINER, {
          initialization: { amount: cardForm.monto },
          customization: { visual: { style: { theme: "dark" } } },
          callbacks: {
            onReady: () => {
              if (!cancelled) setCardReady(true);
            },
            onSubmit: (formData) =>
              submitCardRef.current?.({ ...formData, guardar: guardarRef.current }),
            onError: (brickError) => {
              console.error("[checkout] error del formulario de Mercado Pago:", brickError);
            },
          },
        });
        if (cancelled) created?.unmount?.();
        else controller = created;
      } catch (err) {
        console.error("[checkout] no se pudo montar el formulario de tarjeta:", err);
        if (!cancelled) {
          setCardForm(null);
          setError("No se pudo cargar el formulario de pago. Recargá la página e intentá de nuevo.");
        }
      }
    })();
    return () => {
      cancelled = true;
      try {
        controller?.unmount?.();
      } catch {
        // el formulario ya no estaba montado
      }
    };
  }, [open, cardForm]);

  if (!open) return null;

  // Pago con dinero real: muestra el formulario de tarjeta de Mercado Pago
  // dentro de este mismo modal. No redirige a la web ni a la app de Mercado
  // Pago: el cobro se hace contra nuestro backend.
  const handlePayWithCard = async () => {
    if (busy) return;
    if (compraBloqueada) {
      setError("Los organizadores no pueden comprar entradas");
      return;
    }
    if (esGratuita) {
      setBusy(true);
      try {
        await createEntrada(evento.id);
        window.location.assign('/billetera');
        return;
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
      if (data?.pagoId && data?.preferenceId !== "sandbox") {
        const publicKey = data.publicKey || import.meta.env.VITE_MP_PUBLIC_KEY || "";
        if (!publicKey) {
          setError("Los pagos con tarjeta no están disponibles: falta configurar la clave pública de Mercado Pago (MP_PUBLIC_KEY).");
        } else if (typeof window.MercadoPago !== "function") {
          setError("No se pudo cargar Mercado Pago. Revisá tu conexión y recargá la página.");
        } else {
          // Si el usuario ya guardo tarjetas, se ofrecen primero.
          let guardadas = [];
          try {
            guardadas = (await listarTarjetas())?.tarjetas || [];
          } catch {
            // sin tarjetas guardadas: se muestra el formulario completo
          }
          setPayQr(null);
          setTarjetas(guardadas);
          setTarjetaId(guardadas[0]?.id ?? null);
          setCardForm({
            pagoId: data.pagoId,
            monto: Number(data.monto ?? precio),
            publicKey,
            modo: guardadas.length ? "guardada" : "nueva",
          });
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

  // Pago con el dinero disponible en la cuenta de Mercado Pago, sin tarjeta:
  // abre en otra pestaña un checkout limitado a "dinero en cuenta" y este
  // modal queda esperando la confirmacion.
  const handlePayWithAccount = async () => {
    if (cuentaBusy || esGratuita) return;
    if (compraBloqueada) {
      setError("Los organizadores no pueden comprar entradas");
      return;
    }
    setCuentaBusy(true);
    setError("");
    // La pestaña se abre ya mismo, dentro del click, para que el navegador no
    // la bloquee como popup; despues se la manda al checkout.
    const popup = window.open("", "_blank");
    try {
      const data = await startPago();
      if (data?.preferenceId === "sandbox" && data?.initPoint) {
        // Modo sandbox: el backend ya aprobo el pago, ir a la pantalla de exito.
        popup?.close();
        window.location.assign(data.initPoint);
        return;
      }
      if (!data?.pagoId) {
        popup?.close();
        setError("No se pudo iniciar el pago con dinero en cuenta");
        return;
      }
      const checkout = await crearCheckoutDineroEnCuenta(data.pagoId);
      if (!checkout?.initPoint) {
        popup?.close();
        setError("No se pudo iniciar el pago con dinero en cuenta");
        return;
      }
      if (popup) popup.location.href = checkout.initPoint;
      else window.location.assign(checkout.initPoint);
      setPayQr(null);
      setCuentaUrl(checkout.initPoint);
      setWaitingPaymentId(data.pagoId);
      setMostrarEspera(true);
    } catch (err) {
      popup?.close();
      setError(
        err?.status === 401
          ? SESION_EXPIRADA
          : err.message || "No se pudo iniciar el pago con dinero en cuenta",
      );
    } finally {
      setCuentaBusy(false);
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
      // Algunos medios no exponen un checkout hospedado (por ejemplo un pago
      // local): en ese caso no tiene sentido un QR y seguimos con el flujo
      // normal, sin dejar al usuario con un error sin salida.
      const checkoutUrl = data?.initPoint || data?.sandboxInitPoint || "";
      if (!checkoutUrl) {
        if (data?.pagoId) setWaitingPaymentId(data.pagoId);
        showToast(
          data?.pagoId
            ? "Pago iniciado. Cuando se apruebe, lo vas a ver en Mis Tickets."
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

  // Paga con la tarjeta guardada elegida: Mercado Pago tokeniza el codigo de
  // seguridad en su iframe y nuestro backend cobra con ese token.
  const handlePayWithSavedCard = async () => {
    if (pagandoGuardada || !tarjetaId || !mpGuardadaRef.current) return;
    setPagandoGuardada(true);
    setError("");
    try {
      let token = null;
      try {
        token = await mpGuardadaRef.current.fields.createCardToken({ cardId: tarjetaId });
      } catch {
        token = null;
      }
      if (!token?.id) {
        setError("Revisá el código de seguridad de la tarjeta.");
        return;
      }
      await submitCardRef.current?.({ token: token.id, card_id: tarjetaId, installments: 1 });
    } finally {
      setPagandoGuardada(false);
    }
  };

  const handleEliminarTarjeta = async (id) => {
    if (!window.confirm("¿Eliminar esta tarjeta guardada?")) return;
    setError("");
    try {
      await eliminarTarjeta(id);
      const restantes = tarjetas.filter((t) => t.id !== id);
      setTarjetas(restantes);
      if (!restantes.length) {
        setTarjetaId(null);
        setCardForm((prev) => (prev ? { ...prev, modo: "nueva" } : prev));
      } else if (tarjetaId === id) {
        setTarjetaId(restantes[0].id);
      }
    } catch (err) {
      setError(err.message || "No se pudo eliminar la tarjeta");
    }
  };

  const esperandoPago = Boolean(waitingPaymentId) && mostrarEspera;

  // Vuelve a la pantalla de medios de pago. No corta el polling del pago que
  // pudo haber quedado abierto en Mercado Pago: si igual se aprueba, la
  // entrada QR aparece sola. (Antes quedaba el spinner de "esperando" porque
  // el estado de espera seguia activo.)
  const volverAMetodosDePago = () => {
    setPayQr(null);
    setMostrarEspera(false);
    setCardForm(null);
    setCuentaUrl(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
      style={{ backgroundColor: "rgba(0,0,0,0.7)", zIndex: 2000 }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 420,
          maxHeight: "92vh",
          overflowY: "auto",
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

        {cardForm?.modo === "guardada" ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <p style={{ fontSize: 13, color: "#a3a3a3", margin: 0 }}>Tus tarjetas guardadas</p>
            {tarjetas.map((t) => {
              const activa = t.id === tarjetaId;
              return (
                <div
                  key={t.id}
                  style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 14px", borderRadius: 14, background: "#1a1a1c", border: `1px solid ${activa ? MP_BLUE : "#333339"}` }}
                >
                  <label style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, minWidth: 0, cursor: "pointer" }}>
                    <input
                      type="radio"
                      name="timeqr-tarjeta-guardada"
                      checked={activa}
                      onChange={() => setTarjetaId(t.id)}
                    />
                    {t.logo ? <img src={t.logo} alt="" style={{ height: 20 }} /> : <CardIcon />}
                    <span style={{ fontSize: 14, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {t.marca} •••• {t.ultimos4}
                    </span>
                    {t.vencimiento && <span style={{ fontSize: 12, color: "#a3a3a3" }}>{t.vencimiento}</span>}
                  </label>
                  <button
                    type="button"
                    onClick={() => handleEliminarTarjeta(t.id)}
                    aria-label={`Eliminar la tarjeta terminada en ${t.ultimos4}`}
                    title="Eliminar tarjeta"
                    style={{ background: "none", border: "none", color: "#a3a3a3", cursor: "pointer", fontSize: 18, lineHeight: 1, padding: 4 }}
                  >
                    ×
                  </button>
                </div>
              );
            })}
            <label htmlFor={CVV_CONTAINER} style={{ fontSize: 13, color: "#a3a3a3" }}>Código de seguridad</label>
            <div
              id={CVV_CONTAINER}
              style={{ height: 46, padding: "0 12px", borderRadius: 12, background: "#fff", border: "1px solid #333339", overflow: "hidden" }}
            />
            <button
              type="button"
              onClick={handlePayWithSavedCard}
              disabled={pagandoGuardada}
              style={{ width: "100%", padding: "16px 20px", background: MP_BLUE, color: "#fff", fontWeight: 700, fontSize: 15, borderRadius: 16, border: "none", cursor: pagandoGuardada ? "default" : "pointer", opacity: pagandoGuardada ? 0.6 : 1 }}
            >
              {pagandoGuardada ? "Procesando..." : `Pagar ${formatPrecio(precio)}`}
            </button>
            <button
              type="button"
              onClick={() => setCardForm((prev) => (prev ? { ...prev, modo: "nueva" } : prev))}
              style={{ width: "100%", padding: "12px 16px", background: "#1a1a1c", color: "#fff", fontWeight: 500, fontSize: 13, borderRadius: 14, border: "1px solid #333339", cursor: "pointer" }}
            >
              Usar otra tarjeta
            </button>
            <button
              type="button"
              onClick={volverAMetodosDePago}
              style={{ width: "100%", padding: "12px 16px", background: "transparent", color: "#fff", fontWeight: 500, fontSize: 13, borderRadius: 14, border: "1px solid #333339", cursor: "pointer" }}
            >
              Cancelar y elegir otro medio
            </button>
          </div>
        ) : cardForm ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {!cardReady && (
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, padding: "12px 0" }}>
                <MpSpinner />
                <p style={{ fontSize: 12.5, color: "#a3a3a3", margin: 0 }}>Cargando el formulario de pago…</p>
              </div>
            )}
            <div id={CARD_BRICK_CONTAINER} />
            {cardReady && (
              <label style={{ display: "flex", alignItems: "flex-start", gap: 8, fontSize: 12.5, color: "#d4d4d4", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={guardar}
                  onChange={(e) => setGuardar(e.target.checked)}
                  style={{ marginTop: 2 }}
                />
                <span>
                  Guardar esta tarjeta para mis próximas compras.
                  <span style={{ display: "block", color: "#a3a3a3", fontSize: 11.5 }}>
                    Los datos quedan protegidos en Mercado Pago, no en este sitio. Siempre te vamos a pedir el código de seguridad.
                  </span>
                </span>
              </label>
            )}
            <button
              type="button"
              onClick={volverAMetodosDePago}
              style={{ width: "100%", padding: "12px 16px", background: "transparent", color: "#fff", fontWeight: 500, fontSize: 13, borderRadius: 14, border: "1px solid #333339", cursor: "pointer" }}
            >
              Cancelar y elegir otro medio
            </button>
          </div>
        ) : payQr ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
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
              {cuentaUrl
                ? "Iniciá sesión en la pestaña de Mercado Pago y pagá con el dinero disponible en tu cuenta. Cuando se apruebe, esta ventana se actualiza sola y lo vas a ver en Mis Tickets."
                : "Tu pago está en revisión. Cuando se apruebe, esta ventana se actualiza sola y lo vas a ver en Mis Tickets."}
            </p>
            {cuentaUrl && (
              <button
                type="button"
                onClick={() => window.open(cuentaUrl, "_blank")}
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
                setCuentaUrl(null);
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
        ) : esAdmin ? (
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
              background: "#2ecc71",
              color: "#0b1f13",
              fontWeight: 700,
              fontSize: 15,
              borderRadius: 16,
              border: "none",
              cursor: busy ? "default" : "pointer",
              opacity: busy ? 0.6 : 1,
            }}
          >
            {busy ? "Procesando..." : "Obtener sin pagar (Admin)"}
          </button>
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
              {busy ? "Procesando..." : esGratuita ? "Obtener entrada gratuita" : "Pagar con tarjeta"}
            </button>

            {!esGratuita && (
              <>
                {/* Dinero disponible en la cuenta de Mercado Pago, sin tarjeta */}
                <button
                  type="button"
                  onClick={handlePayWithAccount}
                  disabled={cuentaBusy}
                  style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "14px 20px", background: "#1a1a1c", color: "#fff", fontWeight: 600, fontSize: 14, borderRadius: 16, border: `1px solid ${MP_BLUE}`, cursor: cuentaBusy ? "default" : "pointer", opacity: cuentaBusy ? 0.6 : 1 }}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="18" height="18" aria-hidden="true">
                    <path d="M3.5 7.5A2.5 2.5 0 0 1 6 5h11.5v3" />
                    <path d="M3.5 7.5v9A2.5 2.5 0 0 0 6 19h14.5V8H6a2.5 2.5 0 0 1-2.5-.5z" />
                    <circle cx="16.5" cy="13.5" r="1.2" fill="currentColor" stroke="none" />
                  </svg>
                  {cuentaBusy ? "Abriendo Mercado Pago..." : "Pagar con dinero en cuenta"}
                </button>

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
