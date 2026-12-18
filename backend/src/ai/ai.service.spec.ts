import { AiService } from './ai.service';

describe('AiService', () => {
  const originalEnv = process.env;
  const originalFetch = global.fetch;

  beforeEach(() => {
    process.env = { ...originalEnv };
    delete process.env.GROQ_API_KEY;
    delete process.env.VITE_GROQ_API_KEY;
    delete process.env.GROQ_MODEL;
    delete process.env.GROK_API_KEY;
    delete process.env.XAI_API_KEY;
    delete process.env.AI_API_KEY;
    delete process.env.GEMINI_API_KEY;
    delete process.env.VITE_GEMINI_API_KEY;
  });

  afterAll(() => {
    process.env = originalEnv;
    global.fetch = originalFetch;
  });

  it('devuelve cadena vacia si la consulta esta vacia', async () => {
    const service = new AiService();
    await expect(service.chat('   ')).resolves.toEqual({ answer: '' });
  });

  it('consulta la API de Groq cuando GROQ_API_KEY esta configurada', async () => {
    process.env.GROQ_API_KEY = 'gsk_test_groq_key_123';
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: 'Podés ver tus entradas en la sección Mis Tickets.',
            },
          },
        ],
      }),
    });
    global.fetch = fetchMock;

    const service = new AiService();
    const res = await service.chat('¿Dónde veo mis tickets comprados?');

    expect(res).toEqual({
      answer: 'Podés ver tus entradas en la sección Mis Tickets.',
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('https://api.groq.com/openai/v1/chat/completions');
    expect(init.headers.Authorization).toBe('Bearer gsk_test_groq_key_123');
  });

  it('detecta automaticamente una clave de Groq (gsk_) aunque este en VITE_GEMINI_API_KEY', async () => {
    process.env.VITE_GEMINI_API_KEY = 'gsk_pasted_in_gemini_var';
    const fetchMock = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: 'Respuesta desde Groq.' } }],
      }),
    });
    global.fetch = fetchMock;

    const service = new AiService();
    const res = await service.chat('¿Cómo funciona el estacionamiento?');

    expect(res).toEqual({ answer: 'Respuesta desde Groq.' });
    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://api.groq.com/openai/v1/chat/completions',
    );
  });

  it('ignora la clave dummy de desarrollo y usa el fallback local si no hay clave real', async () => {
    process.env.VITE_GEMINI_API_KEY =
      'AIzaSyDummyKeyForLocalDevelopmentReplaceWithRealKey';
    const fetchMock = jest.fn();
    global.fetch = fetchMock;

    const service = new AiService();
    const res = await service.chat('hola');

    expect(fetchMock).not.toHaveBeenCalled();
    expect(res.answer).toContain('asistente de Time QR');
  });

  it('cae al fallback local cuando la API externa responde error', async () => {
    process.env.GROQ_API_KEY = 'gsk_invalid_key';
    const fetchMock = jest.fn().mockResolvedValue({
      ok: false,
      status: 401,
    });
    global.fetch = fetchMock;

    const service = new AiService();
    const res = await service.chat('¿Cómo puedo cancelar mi entrada?');

    expect(res.answer).toContain('Mis Tickets');
  });
});
