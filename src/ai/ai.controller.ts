import {
  Body,
  Controller,
  Post,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { AiService } from './ai.service.js';
import { SuggestPriorityDto } from './dto/suggest-priority.dto.js';

@UseGuards(JwtAuthGuard)
@Controller('ai')
export class AiController {
  constructor(
    private readonly aiService: AiService,
  ) {}

  @Post('suggest-priority')
  suggestPriority(
    @Body() dto: SuggestPriorityDto,
  ) {
    return this.aiService.suggestPriority(
      dto.title,
      dto.description,
    );
  }
}
