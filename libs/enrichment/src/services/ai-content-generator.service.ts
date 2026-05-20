import { Injectable } from '@nestjs/common';
import { ContentLanguage, ContentProvider } from '@prisma/client';
import { PrismaService } from '@hotelier/database';

const SUPPORTED_LANGUAGES: ContentLanguage[] = [
  ContentLanguage.EN,
  ContentLanguage.RU,
  ContentLanguage.UZ,
  ContentLanguage.TJ,
];

/**
 * AI content generation — NEVER overwrites verified supplier data.
 * All AI fields stored separately with isAiGenerated=true.
 */
@Injectable()
export class AiContentGeneratorService {
  constructor(private readonly prisma: PrismaService) {}

  async generateMultilingualSummaries(
    masterHotelId: string,
    factualContext: {
      name: string;
      city?: string;
      country?: string;
      amenities?: string[];
      beachInfo?: Record<string, unknown>;
    },
  ): Promise<void> {
    for (const language of SUPPORTED_LANGUAGES) {
      const content = this.buildSummary(factualContext, language);
      await this.prisma.hotelDescription.upsert({
        where: {
          masterHotelId_language_descriptionType_isCanonical: {
            masterHotelId,
            language,
            descriptionType: 'ai_summary',
            isCanonical: false,
          },
        },
        create: {
          masterHotelId,
          language,
          descriptionType: 'ai_summary',
          content,
          isCanonical: false,
          isAiGenerated: true,
          aiConfidence: 75,
          source: ContentProvider.AI_GENERATED,
          dataConfidence: 'AI_GENERATED',
        },
        update: {
          content,
          aiConfidence: 75,
          updatedAt: new Date(),
        },
      });
    }
  }

  private buildSummary(
    ctx: {
      name: string;
      city?: string;
      country?: string;
      amenities?: string[];
    },
    language: ContentLanguage,
  ): string {
    const location = [ctx.city, ctx.country].filter(Boolean).join(', ');
    const amenityList = ctx.amenities?.slice(0, 5).join(', ') ?? '';

    const templates: Record<ContentLanguage, string> = {
      EN: `${ctx.name} is a premium resort property located in ${location}. Key features include: ${amenityList}. [AI-generated summary based on verified data — not independently verified.]`,
      RU: `${ctx.name} — премиальный курортный отель в ${location}. Основные удобства: ${amenityList}. [ИИ-сгенерированное описание на основе проверенных данных.]`,
      UZ: `${ctx.name} — ${location} dagi premium kurort mehmonxonasi. [AI tomonidan tasdiqlangan ma'lumotlar asosida yaratilgan.]`,
      TJ: `${ctx.name} — мехмонхонаи люксӣ дар ${location}. [Тавсифи AI аз рӯи маълумоти тасдиқшуда.]`,
      TR: `${ctx.name} - ${location}. [AI summary]`,
      AR: `${ctx.name} - ${location}. [AI summary]`,
    };

    return templates[language];
  }
}
