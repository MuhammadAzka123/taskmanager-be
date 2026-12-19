import {
  BadGatewayException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { SuggestedPriority } from './interfaces/suggested-priority.interface.js';
import { parseAiPriority } from './ai.utils.js';

interface GroqResponse {
  choices?: {
    message?: {
      content?: string;
    };
  }[];
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(
    private readonly configService: ConfigService,
  ) {}

  async suggestPriority(
    title: string,
    description?: string,
  ): Promise<SuggestedPriority> {
    const apiKey = this.configService.get<string>('AI_API_KEY');
    const apiUrl = this.configService.get<string>('AI_API_URL');
    const model = this.configService.get<string>('AI_MODEL');

    if (!apiKey || !apiUrl || !model) {
      throw new BadGatewayException(
        'Konfigurasi layanan AI belum lengkap',
      );
    }

    const systemPrompt = `
Kamu adalah asisten yang membantu menentukan prioritas sebuah task.
Tentukan prioritas berdasarkan urgensi, deadline, dan tingkat kepentingan.

Gunakan hanya tiga kategori:
- low: tugas tidak mendesak dan kepentingannya rendah.
- medium: tugas memiliki kepentingan atau urgensi sedang.
- high: tugas sangat penting atau mendesak.

Balas hanya dalam format JSON dengan struktur:
{
  "priority": "low | medium | high",
  "reason": "Alasan singkat penentuan prioritas"
}

Jangan menambahkan teks di luar JSON.
`;

    let response: Response;

    try {
      response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages: [
            {
              role: 'system',
              content: systemPrompt,
            },
            {
              role: 'user',
              content: JSON.stringify({
                title,
                description: description ?? '',
              }),
            },
          ],
          response_format: {
            type: 'json_object',
          },
          temperature: 0,
        }),
      });
    } catch (error) {
      this.logger.error(
        'Gagal menghubungi layanan AI',
        error instanceof Error ? error.stack : undefined,
      );

      throw new BadGatewayException(
        'Gagal menghubungi layanan AI',
      );
    }

    if (!response.ok) {
      this.logger.error(
        `Layanan AI merespons status ${response.status}`,
      );

      throw new BadGatewayException(
        'Layanan AI sedang bermasalah',
      );
    }

    const data = (await response.json()) as GroqResponse;

    try {
      return parseAiPriority(data);
    } catch {
      throw new BadGatewayException(
        'Respons AI tidak dapat diproses',
      );
    }
  }
}
