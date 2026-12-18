"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var AiService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AiService = void 0;
const common_1 = require("@nestjs/common");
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
function cleanEnvValue(raw) {
    if (!raw)
        return '';
    const trimmed = raw
        .trim()
        .replace(/^['"]|['"]$/g, '')
        .trim();
    if (!trimmed || DUMMY_KEYS.has(trimmed))
        return '';
    return trimmed;
}
function detectKindByPrefix(apiKey, fallbackKind) {
    if (apiKey.startsWith('gsk_'))
        return 'groq';
    if (apiKey.startsWith('xai-'))
        return 'xai';
    if (apiKey.startsWith('AIza'))
        return 'gemini';
    return fallbackKind;
}
let AiService = AiService_1 = class AiService {
    logger = new common_1.Logger(AiService_1.name);
    resolveProviders() {
        const candidates = [
            { raw: process.env.GROQ_API_KEY, defaultKind: 'groq' },
            { raw: process.env.VITE_GROQ_API_KEY, defaultKind: 'groq' },
            { raw: process.env.GROK_API_KEY, defaultKind: 'xai' },
            { raw: process.env.XAI_API_KEY, defaultKind: 'xai' },
            { raw: process.env.AI_API_KEY, defaultKind: 'groq' },
            { raw: process.env.GEMINI_API_KEY, defaultKind: 'gemini' },
            { raw: process.env.VITE_GEMINI_API_KEY, defaultKind: 'gemini' },
        ];
        const seen = new Set();
        const resolved = [];
        for (const candidate of candidates) {
            const apiKey = cleanEnvValue(candidate.raw);
            if (!apiKey || seen.has(apiKey))
                continue;
            seen.add(apiKey);
            resolved.push({
                kind: detectKindByPrefix(apiKey, candidate.defaultKind),
                apiKey,
            });
        }
        return resolved;
    }
    async callOpenAiCompatible(url, apiKey, models, query, providerLabel) {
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
                    this.logger.warn(`${providerLabel} (${model}) respondió HTTP ${res.status}`);
                    continue;
                }
                const data = (await res.json());
                const text = data?.choices?.[0]?.message?.content?.trim();
                if (text)
                    return text;
            }
            catch (err) {
                this.logger.warn(`Error de red consultando ${providerLabel} (${model}): ${err.message}`);
            }
        }
        return null;
    }
    async callGemini(apiKey, query) {
        const model = cleanEnvValue(process.env.GEMINI_MODEL) || 'gemini-flash-latest';
        try {
            const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`, {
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
            });
            if (!res.ok) {
                this.logger.warn(`Gemini (${model}) respondió HTTP ${res.status}`);
                return null;
            }
            const data = (await res.json());
            const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
            return text || null;
        }
        catch (err) {
            this.logger.warn(`Error de red consultando Gemini (${model}): ${err.message}`);
            return null;
        }
    }
    async chat(query) {
        const trimmed = query?.trim() ?? '';
        if (!trimmed) {
            return { answer: '' };
        }
        for (const provider of this.resolveProviders()) {
            let answer = null;
            if (provider.kind === 'groq') {
                const customModel = cleanEnvValue(process.env.GROQ_MODEL);
                const models = customModel
                    ? [customModel]
                    : ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'];
                answer = await this.callOpenAiCompatible('https://api.groq.com/openai/v1/chat/completions', provider.apiKey, models, trimmed, 'Groq');
            }
            else if (provider.kind === 'xai') {
                const customModel = cleanEnvValue(process.env.GROK_MODEL);
                const models = customModel
                    ? [customModel]
                    : ['grok-3-mini', 'grok-2-latest'];
                answer = await this.callOpenAiCompatible('https://api.x.ai/v1/chat/completions', provider.apiKey, models, trimmed, 'Grok/xAI');
            }
            else {
                answer = await this.callGemini(provider.apiKey, trimmed);
            }
            if (answer) {
                return { answer };
            }
        }
        return { answer: this.localFallback(trimmed) };
    }
    localFallback(query) {
        const q = query.toLowerCase();
        if (q === 'hola' ||
            q === 'hola!' ||
            q.includes('buen') ||
            q.startsWith('hol')) {
            return '¡Hola! Soy el asistente de Time QR. Puedo ayudarte con compras, entradas, códigos QR, cancelaciones, estacionamiento o catering. ¿Qué necesitás saber?';
        }
        if (q.includes('cancel') ||
            q.includes('reembols') ||
            q.includes('devol') ||
            q.includes('baja')) {
            return 'Podés cancelar tu entrada o servicio activo desde la sección "Mis Tickets" antes del inicio del evento, según el estado de la reserva y las políticas del organizador.';
        }
        if (q.includes('compr') || q.includes('reserva') || q.includes('pagar')) {
            return 'Para comprar o reservar una entrada desde el panel, hacé clic en la imagen del evento o en "Vista previa" y completá el checkout con Mercado Pago (o al instante si es gratuito). Tu QR aparecerá en "Mis Tickets".';
        }
        if (q.includes('qr') ||
            q.includes('acceso') ||
            q.includes('entrada') ||
            q.includes('ticket')) {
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
};
exports.AiService = AiService;
exports.AiService = AiService = AiService_1 = __decorate([
    (0, common_1.Injectable)()
], AiService);
//# sourceMappingURL=ai.service.js.map