-- Time QR - Sprint 3
-- Semilla: un usuario por rol para pruebas
-- Contrasenas: admin123, organizer123, staff123, participant123

INSERT INTO usuarios (id, email, password_hash, nombre, rol, activo)
VALUES
  (gen_random_uuid(), 'admin@timeqr.app', '$2b$10$7EnaS5ZjiThk2ROJPwKEuu57UNVXISlkH6rEL1AmQTNVd2Ftmj79.', 'Admin Time QR', 'admin', true),
  (gen_random_uuid(), 'organizer@timeqr.app', '$2b$10$rI39QoDNIjr95q5RbePzz.B1YsJvH4p/qBb.2IsS.0weCESvTy/ni', 'Organizador Demo', 'organizer', true),
  (gen_random_uuid(), 'staff@timeqr.app', '$2b$10$j9./8YRXfIY.9u3xARq9Me4PyRQjnQj6ZZnkE1fHjvnjM4jkAaXNS', 'Controlador Demo', 'staff', true),
  (gen_random_uuid(), 'participant@timeqr.app', '$2b$10$yow0R.bmKLzUzD.etxpg6uEAjmsQbpRVi.anR7qb7depaj5tflIb6', 'Participante Demo', 'participant', true)
ON CONFLICT (email) DO NOTHING;
