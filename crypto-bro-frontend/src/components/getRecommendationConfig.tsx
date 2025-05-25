import { MinusCircle, TrendingDown, TrendingUp } from "lucide-react";

export const getRecommendationConfig = (recommendation: string) => {
  switch (recommendation) {
    case "buy":
      return {
        variant: "default" as const,
        icon: <TrendingUp className="h-4 w-4 mr-1" />,
        className: "bg-green-500 hover:bg-green-600",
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
