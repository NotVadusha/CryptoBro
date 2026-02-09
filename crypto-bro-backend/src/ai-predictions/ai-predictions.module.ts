import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AiPredictionsController } from './ai-predictions.controller';
import { AiPredictionsService } from './ai-predictions.service';
import { AiPrediction } from './entities/ai-prediction.entity';

@Module({
  imports: [TypeOrmModule.forFeature([AiPrediction])],
  controllers: [AiPredictionsController],
  providers: [AiPredictionsService],
})
export class AiPredictionsModule {}
