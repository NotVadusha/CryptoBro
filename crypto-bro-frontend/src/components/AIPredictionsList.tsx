import { getPredictions } from "@/api/cryptoBroBackendService";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useQuery } from "@tanstack/react-query";
import { getRecommendationConfig } from "./getRecommendationConfig";

interface AIPrediction {
  id: string;
  crypto_symbol: string;
  langfuse_trace_id: string;
  generated_at: string;
  risk_level: "low" | "medium" | "high";
  recommendation: "buy" | "sell" | "hold";
  summary: string;
}

interface AIPredictionsListProps {
  onPredictionClick?: (prediction: AIPrediction) => void;
}

export const AIPredictionsList: React.FC<AIPredictionsListProps> = ({
  onPredictionClick,
}) => {
  const { data: predictions, isLoading } = useQuery({
    queryKey: ["predictions"],
    queryFn: () => getPredictions(),
  });

  const getRiskScoreColor = (riskLevel: string) => {
    switch (riskLevel) {
      case "low":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200";
      case "medium":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200";
      case "high":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200";
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return (
      date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "2-digit",
      }) +
      ", " +
      date.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
      })
    );
  };

  const getPreview = (summary: string, maxLength: number = 80) => {
    // Remove markdown formatting for preview
    const cleanText = summary.replace(/[#*_`[\]]/g, "").trim();
    if (cleanText.length <= maxLength) return cleanText;
    return cleanText.substring(0, maxLength) + "...";
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>AI Predictions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex space-x-4">
                <Skeleton className="h-12 w-16" />
                <Skeleton className="h-12 w-20" />
                <Skeleton className="h-12 w-40" />
                <Skeleton className="h-12 w-24" />
                <Skeleton className="h-12 flex-1" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!predictions?.length) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>AI Predictions</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-center py-8">
            No predictions available at the moment.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>AI Predictions ({predictions.length})</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Symbol</TableHead>
              <TableHead>Action</TableHead>
              <TableHead>Date & Time</TableHead>
              <TableHead>Risk Score</TableHead>
              <TableHead>Preview</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {predictions?.map((prediction) => {
              const config = getRecommendationConfig(prediction.recommendation);
              return (
                <TableRow
                  key={prediction.id}
                  className={
                    onPredictionClick ? "cursor-pointer hover:bg-muted/70" : ""
                  }
                  onClick={() => onPredictionClick?.(prediction)}
                >
                  <TableCell className="font-medium">
                    {prediction.crypto_symbol.toUpperCase()}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={config.variant}
                      className={`flex items-center w-fit ${config.className}`}
                    >
                      {config.icon}
                      {prediction.recommendation.toUpperCase()}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-mono text-sm">
                    {formatDate(prediction.generated_at)}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className={getRiskScoreColor(prediction.risk_level)}
                    >
                      {prediction.risk_level.toUpperCase()}
                    </Badge>
                  </TableCell>
                  <TableCell className="max-w-md">
                    <span className="text-sm text-muted-foreground">
                      {getPreview(prediction.summary)}
                    </span>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};
