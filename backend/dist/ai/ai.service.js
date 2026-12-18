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
const DEFAULT_GROQ_MODELS = [
    'openai/gpt-oss-20b',
    'openai/gpt-oss-120b',
    'qwen/qwen3.8-27b',
];
const NON_CHAT_MODEL_RE = /(whisper|orpheus|tts|guard|safeguard|embed|moderation|audio|playai)/i;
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
function cleanAssistantText(raw) {
    if (!raw)
        return '';
    return raw
        .replace(/<think>[\s\S]*?<\/think>/gi, '')
        .replace(/^\s*<\/think>\s*/i, '')
        .trim();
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
    discoveredGroqModel = null;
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
    async discoverGroqChatModels(apiKey, alreadyTried) {
        try {
            const res = await fetch('https://api.groq.com/openai/v1/models', {
                method: 'GET',
                headers: {
                    Authorization: `Bearer ${apiKey}`,
                    'Content-Type': 'application/json',
                },
            });
            if (!res.ok) {
                this.logger.warn(`Listado de modelos Groq respondió HTTP ${res.status}`);
                return [];
            }
            const payload = (await res.json());
            const ids = (payload.data ?? [])
                .filter((m) => m.active !== false && typeof m.id === 'string')
                .map((m) => m.id)
                .filter((id) => !NON_CHAT_MODEL_RE.test(id) && !alreadyTried.has(id));
            ids.sort((a, b) => {
                const score = (id) => /gpt-oss|llama|qwen|gemma|mixtral|deepseek/i.test(id) ? 0 : 1;
                return score(a) - score(b);
            });
            return ids.slice(0, 3);
        }
        catch (err) {
            this.logger.warn(`No se pudo consultar catálogo de modelos de Groq: ${err.message}`);
            return [];
        }
    }
    async callOpenAiCompatible(url, apiKey, models, query, providerLabel) {
        let sawModelNotFound = false;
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
                        max_tokens: 1500,
                    }),
                });
                if (!res.ok) {
                    if (res.status === 400 || res.status === 404) {
                        sawModelNotFound = true;
                    }
                    this.logger.warn(`${providerLabel} (${model}) respondió HTTP ${res.status}`);
                    continue;
                }
                const data = (await res.json());
                const text = cleanAssistantText(data?.choices?.[0]?.message?.content);
                if (text) {
                    if (providerLabel === 'Groq') {
                        this.discoveredGroqModel = model;
                    }
                    return { answer: text, sawModelNotFound };
                }
            }
            catch (err) {
                this.logger.warn(`Error de red consultando ${providerLabel} (${model}): ${err.message}`);
            }
        }
        return { answer: null, sawModelNotFound };
    }
    async callGroq(apiKey, query) {
        const url = 'https://api.groq.com/openai/v1/chat/completions';
        const customModel = cleanEnvValue(process.env.GROQ_MODEL);
        const initialModels = customModel
            ? [customModel]
            : this.discoveredGroqModel
                ? [
                    this.discoveredGroqModel,
                    ...DEFAULT_GROQ_MODELS.filter((m) => m !== this.discoveredGroqModel),
                ]
                : [...DEFAULT_GROQ_MODELS];
        const firstAttempt = await this.callOpenAiCompatible(url, apiKey, initialModels, query, 'Groq');
        if (firstAttempt.answer)
            return firstAttempt.answer;
        if (firstAttempt.sawModelNotFound) {
            const discovered = await this.discoverGroqChatModels(apiKey, new Set(initialModels));
            if (discovered.length > 0) {
                const secondAttempt = await this.callOpenAiCompatible(url, apiKey, discovered, query, 'Groq');
                if (secondAttempt.answer)
                    return secondAttempt.answer;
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
            const text = cleanAssistantText(data?.candidates?.[0]?.content?.parts?.[0]?.text);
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
                answer = await this.callGroq(provider.apiKey, trimmed);
            }
            else if (provider.kind === 'xai') {
                const customModel = cleanEnvValue(process.env.GROK_MODEL);
                const models = customModel
                    ? [customModel]
                    : ['grok-3-mini', 'grok-2-latest'];
                const res = await this.callOpenAiCompatible('https://api.x.ai/v1/chat/completions', provider.apiKey, models, trimmed, 'Grok/xAI');
                answer = res.answer;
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