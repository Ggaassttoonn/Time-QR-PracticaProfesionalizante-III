export declare class AiService {
    private readonly logger;
    private resolveProviders;
    private callOpenAiCompatible;
    private callGemini;
    chat(query: string): Promise<{
        answer: string;
    }>;
    private localFallback;
}
