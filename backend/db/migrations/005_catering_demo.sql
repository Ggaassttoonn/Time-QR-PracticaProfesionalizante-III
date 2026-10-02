-- Time QR - Sprint 5
-- Catering demo para los eventos publicados (solo si aun no tienen ninguno)

INSERT INTO catering (evento_id, categoria, nombre, descripcion, precio, activo)
SELECT ev.id, c.categoria, c.nombre, c.descripcion, c.precio, true
FROM eventos ev
JOIN LATERAL (
  VALUES
    ('Entradas',  'Empanadas de carne',       'Docena de empanadas caseras',           3500.00),
    ('Platos',    'Milanesas con pure',       'Con guarnicion y salsa criolla',       4500.00),
    ('Bebidas',   'Cerveza artesanal',        'Tres botellas por persona',             6000.00),
    ('Postres',   'Flan casero',              'Porcion individual',                   2200.00)
) AS c(categoria, nombre, descripcion, precio) ON true
WHERE ev.estado = 'publicado'
  AND NOT EXISTS (SELECT 1 FROM catering WHERE catering.evento_id = ev.id)
LIMIT 20;