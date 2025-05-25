import {
  getPredictions,
  type AIPrediction,
} from "@/api/cryptoBroBackendService";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState, type FC } from "react";
import ReactMarkdown from "react-markdown";
import { getRecommendationConfig } from "./getRecommendationConfig";

interface AIPredictionsProps {
  selectedPrediction?: AIPrediction;
}

export const AIPredictions: FC<AIPredictionsProps> = ({
  selectedPrediction,
}) => {
  const [prediction, setPrediction] = useState<AIPrediction | null>(
    selectedPrediction || null,
  );

  const { isLoading } = useQuery({
    queryKey: ["predictions"],
    queryFn: () => getPredictions(),
  });

  useEffect(() => {
    if (selectedPrediction) {
      setPrediction(selectedPrediction);
    }
  }, [selectedPrediction]);

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-32 mt-2" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full mt-2" />
          <Skeleton className="h-4 w-3/4 mt-2" />
        </CardContent>
      </Card>
    );
  }

  if (!prediction) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>No Predictions Available</CardTitle>
          <CardDescription>
            {selectedPrediction
              ? "The selected prediction could not be loaded."
              : "No predictions have been generated yet. Try generating a new prediction first."}
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const config = getRecommendationConfig(prediction.recommendation);
  const displayName =
    prediction.crypto_symbol.charAt(0).toUpperCase() +
    prediction.crypto_symbol.slice(1);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>AI Prediction for {displayName}</CardTitle>
            <CardDescription>
              {selectedPrediction
                ? "Selected from predictions list"
                : "Latest prediction - Based on current market analysis"}
            </CardDescription>
          </div>
          <Badge
            variant={config.variant}
            className={`flex items-center ${config.className}`}
          >
            {config.icon}
            {prediction.recommendation?.toUpperCase()}
          </Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div>
          <h3 className="font-semibold mb-3">Analysis:</h3>
          <div className="prose prose-sm max-w-none dark:prose-invert">
            <ReactMarkdown>{prediction?.summary}</ReactMarkdown>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
