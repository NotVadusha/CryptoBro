import { MinusCircle, TrendingDown, TrendingUp } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { Badge } from "./ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import type { AIPrediction } from "@/api/cryptoBroBackendService";

const getRecommendationConfig = (recommendation: string) => {
  switch (recommendation) {
    case "buy":
      return {
        variant: "default" as const,
        icon: <TrendingUp className="h-4 w-4 mr-1" />,
        className: "bg-green-500 hover:bg-green-600 text-white",
      };
    case "sell":
      return {
        variant: "destructive" as const,
        icon: <TrendingDown className="h-4 w-4 mr-1" />,
        className: "",
      };
    case "hold":
      return {
        variant: "secondary" as const,
        icon: <MinusCircle className="h-4 w-4 mr-1" />,
        className: "",
      };
    default:
      return {
        variant: "default" as const,
        icon: null,
        className: "",
      };
  }
};

export const GeneratedPrediction = ({
  generatedPrediction,
}: {
  generatedPrediction: AIPrediction;
}) => (
  <Card>
    <CardHeader>
      <div className="flex items-center justify-between">
        <div>
          <CardTitle>
            Generated Prediction for{" "}
            {generatedPrediction.crypto_symbol.toUpperCase()}
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Generated at:{" "}
            {new Date(generatedPrediction.generated_at).toLocaleString()}
          </p>
        </div>
        <Badge
          variant={
            getRecommendationConfig(generatedPrediction.recommendation).variant
          }
          className={`flex items-center ${
            getRecommendationConfig(generatedPrediction.recommendation)
              .className
          }`}
        >
          {getRecommendationConfig(generatedPrediction.recommendation).icon}
          {generatedPrediction.recommendation?.toUpperCase()}
        </Badge>
      </div>
    </CardHeader>
    <CardContent>
      <div>
        <h3 className="font-semibold mb-3">Analysis:</h3>
        <div className="prose prose-sm max-w-none dark:prose-invert">
          <ReactMarkdown>{generatedPrediction?.summary}</ReactMarkdown>
        </div>
      </div>
    </CardContent>
  </Card>
);
