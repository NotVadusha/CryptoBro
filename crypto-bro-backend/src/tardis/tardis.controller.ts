import { Controller, Get } from '@nestjs/common';
import { TardisService } from './tardis.service';

@Controller('tardis')
export class TardisController {
  constructor(private readonly tardisService: TardisService) {}

  @Get('list-exchanges')
  listExchanges() {
    return this.tardisService.listExchanges();
  }
}
