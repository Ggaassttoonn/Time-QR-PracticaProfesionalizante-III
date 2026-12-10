# Guía de la carpeta `frontend/src/components/` (Vistas, Botones, Modales y Estilos)

## 1. Vistas (Pantallas completas `*View.jsx`)
- **`LoginView.jsx`**: Pantalla de login, registro, recupero de clave, **botón de Google** y acceso por QR.
- **`DashboardView.jsx`**: Panel principal (`/dashboard`): listado y CRUD de eventos, publicación, imágenes, estadísticas y chat IA.
- **`BilleteraView.jsx`**: Mis Tickets (`/billetera` y `/entradas`): entradas, catering, estacionamientos, QRs y lector QR con cámara.
- **`CateringView.jsx`**: Catálogo, gestión, pago y validación QR de catering (`/catering`).
- **`EstacionamientosView.jsx`**: Playas, reserva/pago de lugares y QR vehicular (`/estacionamientos`).
- **`CalendarioView.jsx`**: Grilla mensual/diaria de eventos publicados (`/calendario`).
- **`UsuariosView.jsx`**: Gestión de usuarios y cambio de roles (`/usuarios`, solo `admin`).
- **`EntranceView.jsx`**: Pantalla de ticket individual y validación en puerta (`/entrada/:token`).
- **`QrApproveView.jsx`**: Pantalla en celular para aprobar un login por QR (`/qr-login/:id`).
- **`CheckoutResultView.jsx`**: Retorno luego de pagar en Mercado Pago (`/checkout/success|failure|pending`).

## 2. Navegación, Botones y Modales
- **`AdminNav.jsx`**: Barra superior de navegación (botones de menú, cambio de tema claro/oscuro y botón de cerrar sesión).
- **`CheckoutModal.jsx`**: Pasarela de pago integrada con Mercado Pago (tarjetas, tarjetas guardadas y dinero en cuenta).
- **`EditEventoModal.jsx`**: Formulario modal para editar datos, cupo, precio, servicios y multimedia de un evento.
- **`LocationPickerModal.jsx` / `MapModal.jsx`**: Selección y visualización de ubicación en mapa interactivo (Leaflet).
- **`EventServicesCards.jsx`**: Tarjetas de acceso rápido a servicios adicionales del evento.

## 3. Estilos (`styles/`)
Hojas CSS específicas por vista y componentes compartidos (`shared.css`, `login.css`, `dashboard.css`, `wallet.css`, `entrance.css`, `premium.css`, `god.css`, `modal-bass.css`).
