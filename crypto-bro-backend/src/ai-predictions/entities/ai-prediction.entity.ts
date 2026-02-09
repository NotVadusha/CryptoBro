import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

export enum RecommendationType {
  BUY = 'buy',
  SELL = 'sell',
  HOLD = 'hold',
}

export enum RiskLevel {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
}

@Entity('ai_predictions')
export class AiPrediction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 10, nullable: false })
  crypto_symbol: string;

  @Column({ type: 'text', nullable: false })
  langfuse_trace_id: string;

  @CreateDateColumn({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  generated_at: Date;

  @Column({
    type: 'enum',
    enum: RecommendationType,
    nullable: false,
  })
  recommendation: RecommendationType;

  @Column({ type: 'text', nullable: false })
  summary: string;

  @Column({
    type: 'enum',
    enum: RiskLevel,
    nullable: false,
  })
  risk_level: RiskLevel;
}
