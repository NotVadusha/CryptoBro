import { Module } from '@nestjs/common';
import { TardisService } from './tardis.service';
import { TardisController } from './tardis.controller';

@Module({
  controllers: [TardisController],
  providers: [TardisService],
})
export class TardisModule {}
