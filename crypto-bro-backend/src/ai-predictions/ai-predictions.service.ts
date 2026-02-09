import { createOpenAI } from '@ai-sdk/openai';
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { generateObject } from 'ai';
import Langfuse from 'langfuse';
import { Repository } from 'typeorm';
import { z } from 'zod';
import getCoinGeckoService from '../CoinGecko/CoinGeckoService';
import getTwitterIoService from '../TwitterIo/TwitterIoService';
import {
  AiPrediction,
  RecommendationType,
  RiskLevel,
} from './entities/ai-prediction.entity';

export interface GeneratePredictionsResponse {
  recommendation: 'buy' | 'sell' | 'hold';
  rationale: string;
  risk_level: 'low' | 'medium' | 'high';
}

@Injectable()
export class AiPredictionsService {
  private readonly openAi = createOpenAI();
  private readonly coinGeckoService = getCoinGeckoService();
  private readonly twitterIoService = getTwitterIoService();
  private readonly langfuse = new Langfuse({
    secretKey: process.env.LANGFUSE_SECRET_KEY,
    publicKey: process.env.LANGFUSE_PUBLIC_KEY,
    baseUrl: process.env.LANGFUSE_URL,
  });

  constructor(
    @InjectRepository(AiPrediction)
    private aiPredictionRepository: Repository<AiPrediction>,
  ) {}

  async getPredictionById(id: string): Promise<AiPrediction> {
    const prediction = await this.aiPredictionRepository.findOne({
      where: { id },
    });

    if (!prediction) {
      throw new NotFoundException('Prediction not found');
    }

    return prediction;
  }

  async getAllPredictions(
    limit: number = 50,
    offset: number = 0,
  ): Promise<AiPrediction[]> {
    return await this.aiPredictionRepository.find({
      take: limit,
      skip: offset,
      order: { generated_at: 'DESC' },
    });
  }

  async generatePrediction(assetId: string): Promise<AiPrediction> {
    const coinMarketData = await this.coinGeckoService.getCoinDetails(assetId);
    const tweets = await this.twitterIoService.getTweetsBySearch(`#${assetId}`);

    // Generate trace ID for Langfuse
    const traceId = `AiPrediction-${assetId}-${new Date().toISOString()}`;

    const prompt = `
      <data>
        **Data:** Below is the latest market data and sentiment information for ${assetId}:
      </data>

      <asset>
        **Asset:** ${assetId} - ${coinMarketData.name}
      </asset>

      <price_data>
        **Price Data (CoinGecko):**
        Current price: ${coinMarketData.market_data.current_price.usd}
        24h change: ${coinMarketData.market_data.price_change_percentage_24h}%
        7d change: ${coinMarketData.market_data.price_change_percentage_7d}%
        30d change: ${coinMarketData.market_data.price_change_percentage_30d}%
        ROI: ${coinMarketData.market_data.roi?.percentage}%
        Recent volume: ${coinMarketData.market_data.total_volume.usd}
        Market cap: ${coinMarketData.market_data.market_cap.usd}
        Market cap rank: ${coinMarketData.market_data.market_cap_rank}
        All-time high: ${coinMarketData.market_data.ath.usd}
        All-time high date: ${coinMarketData.market_data.ath_date.usd}
        All-time high price: ${coinMarketData.market_data.ath.usd}
        All-time high price date: ${coinMarketData.market_data.ath_date.usd}
      </price_data>

      <social_sentiment>
        **Social Sentiment (Twitter):**
        ${tweets
          .slice(0, 10)
          .map((tweet) => tweet.text)
          .join('\n')}
      </social_sentiment>

      <recent_news>
        **Recent News Highlights:**
        ${coinMarketData.additional_notices.join('\n')}
      </recent_news>

      <instruction>
        **Instruction:** *You are a crypto trading assistant. Based on the above market data, sentiment, and news, do you anticipate a significant price spike (up or down) for ${assetId} in the next 30 days? Should the user **BUY** (if an upward surge is likely) or **SELL** (if a downward drop is likely) to profit from the anticipated move? Explain your reasoning briefly.
      </instruction>


      <response_format>
        Add to the summary:
          - A table summarizing key metrics (Price, 24h/7d/30d changes, Volume, Market Cap, ROI, ATH). Use ↑ (up arrow) for positive changes and ↓ (down arrow) for negative changes.
          - An analysis section with detailed reasoning in paragraphs. Be neutral and logical, referencing the data, sentiment, and news. Note any uncertainties or conflicting signals.
          - A final section titled "Recommendation" where you clearly state **BUY**, **SELL**, or **HOLD**, along with the **Risk Level (LOW, MEDIUM, or HIGH)**. Justify why you chose this action and risk rating, considering factors like volatility, sentiment confidence, and news impact.

        **Response Format:**
        {
          "recommendation": "buy" | "sell" | "hold",
          "summary": "string",
          "risk_level": "low" | "medium" | "high"
        }
      </response_format>
    `;

    const trace = this.langfuse.trace({
      name: 'AiPrediction',
      id: traceId,
      input: {
        assetId,
        coinMarketData,
        tweets,
        prompt,
      },
    });

    const result = await generateObject({
      model: this.openAi('o3-2025-04-16', {
        reasoningEffort: 'high',
        structuredOutputs: true,
      }),
      messages: [
        {
          role: 'user',
          content: prompt,
        },
      ],
      schema: z.object({
        recommendation: z.enum(['buy', 'sell', 'hold']),
        summary: z.string(),
        risk_level: z.enum(['low', 'medium', 'high']),
      }),
    });

    trace.generation({
      input: {
        prompt,
      },
      output: result.object,
    });

    trace.update({
      output: result.object,
    });

    const formattedResults = await generateObject({
      model: this.openAi('gpt-4.1-2025-04-14'),
      messages: [
        {
          role: 'user',
          content: `Take the following response and format it in markdown for further display in web application: ${result.object.summary}`,
        },
      ],
      schema: z.object({
        summary: z.string(),
      }),
    });

    trace.generation({
      name: 'Format Summary',
      input: {
        prompt: `Take the following response and format it in markdown for further display in web application: ${result.object.summary}`,
      },
      output: formattedResults.object,
    });

    // Save prediction to database
    const aiPrediction = this.aiPredictionRepository.create({
      crypto_symbol: coinMarketData.symbol.toUpperCase(),
      langfuse_trace_id: traceId,
      recommendation:
        result.object.recommendation.toLowerCase() as RecommendationType,
      summary: formattedResults.object.summary,
      risk_level: result.object.risk_level.toLowerCase() as RiskLevel,
    });

    await this.aiPredictionRepository.save(aiPrediction);

    return aiPrediction;
  }
}
