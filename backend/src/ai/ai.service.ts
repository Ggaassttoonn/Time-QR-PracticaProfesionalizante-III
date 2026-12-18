// =============================================================================
// ARCHIVO: backend/src/ai/ai.service.ts
// FUNCION: Servicio del asistente virtual de Time QR.
// Consulta la API de Groq (o Grok/xAI y Gemini si se configuran) con el
// contexto del sistema, y mantiene respuestas locales de respaldo (fallback).
// =============================================================================
import { Injectable, Logger } from '@nestjs/common';

const SYSTEM_PROMPT = [
  'Sos el asistente virtual oficial de Time QR, una plataforma web de gestión de eventos y control de acceso con códigos QR únicos.',
  'Respondé siempre en español, de forma clara, amable y concisa (máximo 3 o 4 oraciones).',
  'Información clave de Time QR para responder con precisión:',
  '- Explorar y comprar entradas: desde el Panel (/dashboard) o el Calendario (/calendario) se puede buscar eventos por texto o voz. Haciendo clic en la imagen del evento o en "Vista previa" se ven los detalles, ubicación en mapa y opciones de compra.',
  '- Pagos y entradas gratuitas: los eventos gratuitos emiten el QR al instante; los eventos pagos se abonan con Mercado Pago (tarjeta o dinero en cuenta).',
  '- Mis Tickets (/billetera): ahí aparecen todas las entradas activas con su código QR, los servicios contratados, el historial y la opción de cancelar antes del evento.',
  '- Servicios adicionales: según el evento, se puede contratar Catering (/catering) y reservar plaza en Estacionamientos (/estacionamientos), cada uno con su propio código QR.',
  '- Validación en puerta: el staff u organizador escanea el QR una única vez en tiempo real; el servidor bloquea duplicados o reutilizaciones.',
  '- Cuentas y roles: permite iniciar sesión con email/contraseña, con Google o escaneando un QR desde el celular. Roles: participante, organizador, staff y admin.',
  'Si te preguntan algo ajeno a Time QR o a la organización/asistencia a eventos, respondé brevemente y recordá en qué temas de la plataforma podés ayudar.',
].join('\n');

const DUMMY_KEYS = new Set([
  'AIzaSyDummyKeyForLocalDevelopmentReplaceWithRealKey',
  'your_api_key_here',
  'tu_api_key_aqui',
]);

type ProviderKind = 'groq' | 'xai' | 'gemini';

type ResolvedProvider = {
  kind: ProviderKind;
  apiKey: string;
};

type OpenAiChatResponse = {
  choices?: { message?: { content?: string | null } }[];
};

type GeminiResponse = {
  candidates?: { content?: { parts?: { text?: string }[] } }[];
};

function cleanEnvValue(raw: string | undefined): string {
  if (!raw) return '';
  const trimmed = raw
    .trim()
    .replace(/^['"]|['"]$/g, '')
    .trim();
  if (!trimmed || DUMMY_KEYS.has(trimmed)) return '';
  return trimmed;
}

function detectKindByPrefix(
  apiKey: string,
  fallbackKind: ProviderKind,
): ProviderKind {
  if (apiKey.startsWith('gsk_')) return 'groq';
  if (apiKey.startsWith('xai-')) return 'xai';
  if (apiKey.startsWith('AIza')) return 'gemini';
  return fallbackKind;
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  private resolveProviders(): ResolvedProvider[] {
    const candidates: { raw: string | undefined; defaultKind: ProviderKind }[] =
      [
        { raw: process.env.GROQ_API_KEY, defaultKind: 'groq' },
        { raw: process.env.VITE_GROQ_API_KEY, defaultKind: 'groq' },
        { raw: process.env.GROK_API_KEY, defaultKind: 'xai' },
        { raw: process.env.XAI_API_KEY, defaultKind: 'xai' },
        { raw: process.env.AI_API_KEY, defaultKind: 'groq' },
        { raw: process.env.GEMINI_API_KEY, defaultKind: 'gemini' },
        { raw: process.env.VITE_GEMINI_API_KEY, defaultKind: 'gemini' },
      ];

    const seen = new Set<string>();
    const resolved: ResolvedProvider[] = [];

    for (const candidate of candidates) {
      const apiKey = cleanEnvValue(candidate.raw);
      if (!apiKey || seen.has(apiKey)) continue;
      seen.add(apiKey);
      resolved.push({
        kind: detectKindByPrefix(apiKey, candidate.defaultKind),
        apiKey,
      });
    }

    return resolved;
  }

  private async callOpenAiCompatible(
    url: string,
    apiKey: string,
    models: string[],
    query: string,
    providerLabel: string,
  ): Promise<string | null> {
    for (const model of models) {
      try {
        const res = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model,
            messages: [
              { role: 'system', content: SYSTEM_PROMPT },
              { role: 'user', content: query },
            ],
            temperature: 0.4,
            max_tokens: 350,
          }),
        });

        if (!res.ok) {
          this.logger.warn(
            `${providerLabel} (${model}) respondió HTTP ${res.status}`,
          );
          continue;
        }

        const data = (await res.json()) as OpenAiChatResponse;
        const text = data?.choices?.[0]?.message?.content?.trim();
        if (text) return text;
      } catch (err) {
        this.logger.warn(
          `Error de red consultando ${providerLabel} (${model}): ${(err as Error).message}`,
        );
      }
    }
    return null;
  }

  private async callGemini(
    apiKey: string,
    query: string,
  ): Promise<string | null> {
    const model =
      cleanEnvValue(process.env.GEMINI_MODEL) || 'gemini-flash-latest';
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: `${SYSTEM_PROMPT}\n\nPregunta del usuario: ${query}`,
                  },
                ],
              },
            ],
          }),
        },
      );

      if (!res.ok) {
        this.logger.warn(`Gemini (${model}) respondió HTTP ${res.status}`);
        return null;
      }

      const data = (await res.json()) as GeminiResponse;
      const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      return text || null;
    } catch (err) {
      this.logger.warn(
        `Error de red consultando Gemini (${model}): ${(err as Error).message}`,
      );
      return null;
    }
  }

  async chat(query: string): Promise<{ answer: string }> {
    const trimmed = query?.trim() ?? '';
    if (!trimmed) {
      return { answer: '' };
    }

    for (const provider of this.resolveProviders()) {
      let answer: string | null = null;

      if (provider.kind === 'groq') {
        const customModel = cleanEnvValue(process.env.GROQ_MODEL);
        const models = customModel
          ? [customModel]
          : ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'];
        answer = await this.callOpenAiCompatible(
          'https://api.groq.com/openai/v1/chat/completions',
          provider.apiKey,
          models,
          trimmed,
          'Groq',
        );
      } else if (provider.kind === 'xai') {
        const customModel = cleanEnvValue(process.env.GROK_MODEL);
        const models = customModel
          ? [customModel]
          : ['grok-3-mini', 'grok-2-latest'];
        answer = await this.callOpenAiCompatible(
          'https://api.x.ai/v1/chat/completions',
          provider.apiKey,
          models,
          trimmed,
          'Grok/xAI',
        );
      } else {
        answer = await this.callGemini(provider.apiKey, trimmed);
      }

      if (answer) {
        return { answer };
      }
    }

    return { answer: this.localFallback(trimmed) };
  }

  private localFallback(query: string): string {
    const q = query.toLowerCase();

    if (
      q === 'hola' ||
      q === 'hola!' ||
      q.includes('buen') ||
      q.startsWith('hol')
    ) {
      return '¡Hola! Soy el asistente de Time QR. Puedo ayudarte con compras, entradas, códigos QR, cancelaciones, estacionamiento o catering. ¿Qué necesitás saber?';
    }
    if (
      q.includes('cancel') ||
      q.includes('reembols') ||
      q.includes('devol') ||
      q.includes('baja')
    ) {
      return 'Podés cancelar tu entrada o servicio activo desde la sección "Mis Tickets" antes del inicio del evento, según el estado de la reserva y las políticas del organizador.';
    }
    if (q.includes('compr') || q.includes('reserva') || q.includes('pagar')) {
      return 'Para comprar o reservar una entrada desde el panel, hacé clic en la imagen del evento o en "Vista previa" y completá el checkout con Mercado Pago (o al instante si es gratuito). Tu QR aparecerá en "Mis Tickets".';
    }
    if (
      q.includes('qr') ||
      q.includes('acceso') ||
      q.includes('entrada') ||
      q.includes('ticket')
    ) {
      return 'Cada entrada y servicio tiene un código QR único que se valida una sola vez en puerta para evitar duplicados. Podés ver todos tus códigos activos en "Mis Tickets".';
    }
    if (q.includes('estacion') || q.includes('parking') || q.includes('auto')) {
      return 'Podés reservar tu plaza de estacionamiento desde la vista previa del evento o en la sección "Estacionamientos". Al confirmar obtendrás un código QR propio para el ingreso.';
    }
    if (q.includes('cater') || q.includes('comida') || q.includes('menu')) {
      return 'Si el evento cuenta con gastronomía, podés contratar los menús desde la vista previa del evento o en "Catering", generando un QR específico para retirarlo.';
    }
    return `Sobre tu consulta ("${query}"): en Time QR podés explorar eventos en el Panel o Calendario, abonar con Mercado Pago, ver o cancelar tus QR en "Mis Tickets" y sumar catering o estacionamiento.`;
  }
}
