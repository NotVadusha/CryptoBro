import axios from 'axios';
import { CoinDetails, CoinMarketData } from './types';

interface CoinGeckoService {
  getCoinDetails: (coinId: string) => Promise<CoinDetails>;
  getCoinsList: () => Promise<CoinMarketData[]>;
}

const getCoinGeckoService = (): CoinGeckoService => {
  const service = axios.create({
    baseURL: process.env.COINGECKO_API_URL,
    headers: {
      'x-cg-demo-api-key': process.env.COINGECKO_API_KEY,
    },
  });

  return {
    getCoinsList: async () => {
      const response = await service.get<CoinMarketData[]>(`/coins/markets`, {
        params: {
          vs_currency: 'usd',
        },
      });

      return response.data;
    },
    getCoinDetails: async (coinId: string) => {
      const response = await service.get<CoinDetails>(`/coins/${coinId}`);
      return response.data;
    },
  };
};

export default getCoinGeckoService;
