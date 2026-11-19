"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AiService = void 0;
const common_1 = require("@nestjs/common");
const FAQ_ITEMS = [
    {
        question: '¿Cómo funciona TimeQR?',
        answer: 'TimeQR digitaliza el acceso a eventos mediante códigos QR únicos por entrada. Cada ticket se valida en puerta con lectura en tiempo real para evitar duplicados o fraudes.',
    },
    {
        question: '¿Cómo comprobo o reservo mi entrada?',
        answer: 'Desde el panel podés explorar los eventos disponibles y comprar entradas con Mercado Pago. Una vez aprobada la operación, tu código QR se genera automáticamente en "Mis entradas".',
    },
];
let AiService = class AiService {
    async chat(query) {
        if (!query || !query.trim()) {
            return { answer: '' };
        }
        const apiKey = process.env.GEMINI_API_KEY || process.env.VITE_GEMINI_API_KEY;
        if (apiKey) {
            try {
                const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        contents: [
                            {
                                parts: [
                                    {
                                        text: `Eres un asistente de TimeQR. Responde en español, breve y claro. Instrucción importante: para comprar o reservar una entrada desde el dashboard, el usuario debe hacer clic únicamente en la imagen del evento, no en el resto de la tarjeta. Contexto FAQ: ${FAQ_ITEMS.map((i) => i.question + ' ' + i.answer).join(' ')} Pregunta del usuario: ${query}`,
                                    },
                                ],
                            },
                        ],
                    }),
                });
                const data = (await res.json());
                if (data?.candidates?.[0]?.content?.parts?.[0]?.text) {
                    return {
                        answer: data.candidates?.[0]?.content?.parts?.[0]?.text ?? '',
                    };
                }
            }
            catch {
            }
        }
        const q = query.toLowerCase().trim();
        if (q === 'hola' ||
            q === 'hola!' ||
            q.includes('buen') ||
            q.startsWith('hol')) {
            return {
                answer: '¡Hola! Soy el asistente de TimeQR. Puedo ayudarte con compras, entradas, códigos QR, estacionamiento o catering. ¿De qué querés hablar?',
            };
        }
        if (q.includes('compr') || q.includes('reserva') || q.includes('pagar')) {
            return {
                answer: 'Para comprar o reservar una entrada desde el dashboard, hacé clic únicamente en la imagen del evento, no en el resto de la tarjeta. Una vez aprobada la operación, tu QR aparecerá en "Mis entradas".',
            };
        }
        if (q.includes('qr') || q.includes('acceso') || q.includes('entrada')) {
            return {
                answer: 'Cada entrada tiene un código QR único que se valida en puerta. Podés verlo en "Mis entradas" desde tu cuenta.',
            };
        }
        if (q.includes('estacion') || q.includes('parking') || q.includes('auto')) {
            return {
                answer: 'Podés reservar tu plaza de estacionamiento desde el dashboard del evento. La disponibilidad aparece al momento de la compra/reserva.',
            };
        }
        if (q.includes('cater') || q.includes('comida') || q.includes('menu')) {
            return {
                answer: 'La gestión de catering está disponible según el evento. Podés consultar los menús desde tu panel de usuario.',
            };
        }
        return {
            answer: `Respondí sobre tu consulta: "${query}". Puedo ayudarte con compras, reservas, entradas, QR, estacionamiento o catering. ¿Necesitás algo más en particular?`,
        };
    }
};
exports.AiService = AiService;
exports.AiService = AiService = __decorate([
    (0, common_1.Injectable)()
], AiService);
//# sourceMappingURL=ai.service.js.map