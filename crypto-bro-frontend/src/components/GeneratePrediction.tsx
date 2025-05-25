import getCoinGeckoService from "@/api/CoinGecko/CoinGeckoService";
import type { AIPrediction } from "@/api/cryptoBroBackendService";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { VirtualizedSelect } from "@/components/ui/virtualized-select";
import { useQuery } from "@tanstack/react-query";
import { Sparkles } from "lucide-react";
import { useState } from "react";
import { GeneratedPrediction } from "./GeneratedPrediction";
import { GeneratePredictionButton } from "./GeneratePredictionButton";

export const GeneratePrediction: React.FC = () => {
  const [selectedAsset, setSelectedAsset] = useState("");
  const [generatedPrediction, setGeneratedPrediction] =
    useState<AIPrediction | null>(null);

  const { data: assets } = useQuery({
    queryKey: ["assetsList"],
    queryFn: () => getCoinGeckoService().getCoinsList(),
  });

  const handleReset = () => {
    setSelectedAsset("");
    setGeneratedPrediction(null);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5" />
            Generate New AI Prediction
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div>
              <label
                htmlFor="asset-select"
                className="block text-sm font-medium mb-2"
              >
                Select a cryptocurrency:
              </label>
              <VirtualizedSelect
                options={assets || []}
                value={selectedAsset}
                onValueChange={setSelectedAsset}
                placeholder="Select a cryptocurrency"
                searchPlaceholder="Search cryptocurrencies..."
                className="w-full max-w-xs"
                maxHeight={400}
              />
            </div>

            <div className="flex gap-3">
              <GeneratePredictionButton
                setGeneratedPrediction={setGeneratedPrediction}
                selectedAsset={selectedAsset}
              />

              {generatedPrediction && (
                <Button variant="outline" onClick={handleReset}>
                  Generate Another
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {generatedPrediction && (
        <GeneratedPrediction generatedPrediction={generatedPrediction} />
      )}
    </div>
  );
};
