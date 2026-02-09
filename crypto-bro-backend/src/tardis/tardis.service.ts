import { Injectable } from '@nestjs/common';
import axios from 'axios';
import {
  DerivativeTicker,
  Exchange,
  getExchangeDetails,
  normalizeDerivativeTickers,
  replayNormalized,
} from 'tardis-dev';

@Injectable()
export class TardisService {
  constructor() {}

  async listExchanges(): Promise<Exchange[]> {
    return axios
      .get<Exchange[]>('https://api.tardis.dev/v1/exchanges')
      .then((res) => res.data);
  }

  async listCryptoSymbols(exchange?: Exchange) {
    const exchanges = exchange ? [exchange] : await this.listExchanges();

    return Promise.all(
      exchanges.map(async (exchange) => {
        const exchangeDetails = await getExchangeDetails(exchange);
        return exchangeDetails.availableSymbols;
      }),
    );
  }

  async getCryptoData(
    exchange: Exchange,
    symbol: string,
    from: string,
    to: string,
  ): Promise<DerivativeTicker[]> {
    const messages = replayNormalized(
      {
        exchange,
        from,
        to,
        symbols: [symbol],
      },
      normalizeDerivativeTickers,
    );

    const result = [] as DerivativeTicker[];

    for await (const msg of messages) {
      result.push(msg);
    }

    return result;
  }
}
