import axios from "axios";
import { env } from "process";
import type { CoinMarketListItem } from "./types";

interface CoinGeckoService {
  getCoinsList: () => Promise<CoinMarketListItem[]>;
}

const getCoinGeckoService = (): CoinGeckoService => {
  const service = axios.create({
    baseURL: env.VITE_COINGECKO_API_URL,
    headers: {
      "x-cg-demo-api-key": env.VITE_COINGECKO_API_KEY,
    },
  });

  return {
    getCoinsList: async () => {
      const response = await service.get<CoinMarketListItem[]>(`/coins/list`, {
        params: {
          vs_currency: "usd",
        },
      });
      return response.data;
    },
  };
};

export default getCoinGeckoService;
