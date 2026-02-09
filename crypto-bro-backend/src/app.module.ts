import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AiPredictionsModule } from './ai-predictions/ai-predictions.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { databaseConfig } from './config/database.config';
import { TardisModule } from './tardis/tardis.module';

@Module({
  imports: [
    TypeOrmModule.forRoot(databaseConfig),
    AiPredictionsModule,
    TardisModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
