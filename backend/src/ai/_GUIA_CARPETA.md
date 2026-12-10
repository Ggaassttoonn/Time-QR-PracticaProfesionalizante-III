# Guía de la carpeta `backend/src/ai/` (Módulo de Asistente IA)

## ¿Qué hace esta carpeta?
Implementa el asistente virtual integrado en el panel de Time QR (`/api/ai/chat`) para responder dudas frecuentes de los usuarios sobre el funcionamiento de entradas, pagos y códigos QR.

## Archivos dentro de esta carpeta
- **`ai.module.ts`**: Declara `AiModule`, conectando `AiController` y `AiService`.
- **`ai.controller.ts`**: Expone el endpoint `POST /api/ai/chat` que recibe la pregunta del usuario (`question` o `prompt`).
- **`ai.service.ts`**: Procesa la consulta integrándose con Google Gemini (`GEMINI_API_KEY`) y aplicando respuestas de respaldo basadas en preguntas frecuentes locales cuando no hay clave externa configurada.
