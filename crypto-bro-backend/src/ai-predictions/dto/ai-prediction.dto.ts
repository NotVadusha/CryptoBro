import {
  RecommendationType,
  RiskLevel,
} from '../entities/ai-prediction.entity';

export class AiPredictionDto {
  id: string;
  crypto_symbol: string;
  langfuse_trace_id: string;
  generated_at: Date;
  recommendation: RecommendationType;
  summary: string;
  risk_level: RiskLevel;
}

export class CreateAiPredictionResponseDto {
  recommendation: string;
  rationale: string;
  risk_level: string;
}
