import { Controller, Get, Param, Post, Query } from '@nestjs/common';
import { AiPredictionsService } from './ai-predictions.service';
import { AiPredictionDto } from './dto/ai-prediction.dto';

@Controller('ai-predictions')
export class AiPredictionsController {
  constructor(private readonly aiPredictionsService: AiPredictionsService) {}

  @Post(':assetId')
  async generatePrediction(
    @Param('assetId') assetId: string,
  ): Promise<AiPredictionDto> {
    const prediction =
      await this.aiPredictionsService.generatePrediction(assetId);

    const aiPrediction = await this.aiPredictionsService.getPredictionById(
      prediction.id,
    );

    return aiPrediction;
  }

  @Get(':id')
  async getPredictionById(@Param('id') id: string): Promise<AiPredictionDto> {
    return await this.aiPredictionsService.getPredictionById(id);
  }

  @Get()
  async getAllPredictions(
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ): Promise<AiPredictionDto[]> {
    return await this.aiPredictionsService.getAllPredictions(limit, offset);
  }
}
