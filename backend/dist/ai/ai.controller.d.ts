import { AiService } from './ai.service';
type AiChatBody = {
    prompt?: unknown;
    question?: unknown;
};
export declare class AiController {
    private readonly aiService;
    constructor(aiService: AiService);
    chat(body: AiChatBody | undefined): Promise<{
        answer: string;
    }>;
}
export {};
