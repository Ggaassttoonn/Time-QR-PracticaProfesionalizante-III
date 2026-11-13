import { Body, Controller, Post } from '@nestjs/common';
import { AiService } from './ai.service';

@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('chat')
  async chat(@Body() body: any) {
    const { prompt, question, context } = body || {};
    const query = question || prompt || '';
    return this.aiService.chat(query, context);
  }
}
