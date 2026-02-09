import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { AiPrediction } from '../ai-predictions/entities/ai-prediction.entity';

export const databaseConfig: TypeOrmModuleOptions = {
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  username: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_NAME || 'crypto_bro',
  entities: [AiPrediction],
  synchronize: process.env.NODE_ENV !== 'production', // Auto-create/update tables in dev
  logging: process.env.NODE_ENV === 'development',
};
