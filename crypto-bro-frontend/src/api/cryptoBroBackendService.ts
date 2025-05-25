import axios from "axios";
import { env } from "process";

export const cryptoBroBackendService = axios.create({
  baseURL: env.VITE_CRYPTO_BRO_BACKEND_URL,
});

export interface AIPrediction {
  id: string;
  crypto_symbol: string;
  langfuse_trace_id: string;
  generated_at: string;
  risk_level: "low" | "medium" | "high";
  recommendation: "buy" | "sell" | "hold";
  summary: string;
}

export const getPredictions = async () => {
  const response = await cryptoBroBackendService.get<AIPrediction[]>(
    "/ai-predictions",
  );
  return response.data;
};

export const getPredictionById = async (id: string) => {
  const response = await cryptoBroBackendService.get<AIPrediction>(
    `/ai-predictions/${id}`,
  );
  return response.data;
};

export const generatePrediction = async (assetId: string) => {
  const response = await cryptoBroBackendService.post<AIPrediction>(
    `/ai-predictions/${assetId}`,
  );
  return response.data;
};
