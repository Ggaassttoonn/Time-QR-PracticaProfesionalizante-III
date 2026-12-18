export declare class AiService {
    private readonly logger;
    private discoveredGroqModel;
    private resolveProviders;
    private discoverGroqChatModels;
    private callOpenAiCompatible;
    private callGroq;
    private callGemini;
    chat(query: string): Promise<{
        answer: string;
    }>;
    private localFallback;
}
