-- Time QR - Sprint 4
-- Eventos demo para el organizador de pruebas (solo si aun no tiene ninguno)

INSERT INTO eventos (organizador_id, nombre, descripcion, lugar, fecha_hora, entradas_disponibles, imagen_url, estado)
SELECT u.id, e.nombre, e.descripcion, e.lugar, e.fecha_hora::timestamptz, e.aforo, NULL, 'publicado'
FROM usuarios u
JOIN (VALUES
  ('Noche en el Galpon', 'Recital indie', 'Galpon G', '2026-11-15 21:00:00-03', 300),
  ('Feria del Libro', 'Feria cultural', 'Centro Cultural', '2026-12-05 10:00:00-03', 500),
  ('Tech Summit', 'Conferencia tech', 'Hotel Amerian', '2026-10-20 09:00:00-03', 150),
  ('Copa Nocturna', 'Torneo de e-sports', 'Arena Norte', '2026-11-02 20:30:00-03', 400)
) AS e(nombre, descripcion, lugar, fecha_hora, aforo)
  ON u.email = 'organizer@timeqr.app'
WHERE NOT EXISTS (SELECT 1 FROM eventos WHERE organizador_id = u.id);