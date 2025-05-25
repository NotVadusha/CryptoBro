import {
  generatePrediction,
  type AIPrediction,
} from "@/api/cryptoBroBackendService";
import { useMutation } from "@tanstack/react-query";
import { Loader2, Sparkles } from "lucide-react";
import type { Dispatch, FC, SetStateAction } from "react";
import { toast } from "sonner";
import { Button } from "./ui/button";

interface GeneratePredictionButtonProps {
  setGeneratedPrediction: Dispatch<SetStateAction<AIPrediction | null>>;
  selectedAsset: string;
}

export const GeneratePredictionButton: FC<GeneratePredictionButtonProps> = ({
  setGeneratedPrediction,
  selectedAsset,
}) => {
  const {
    mutate: generatePredictionMutation,
    isPending: isGeneratingPrediction,
  } = useMutation({
    mutationFn: (assetId: string) => generatePrediction(assetId),
    onError: (error) => {
      toast.error("Failed to generate prediction", {
        description: error.message,
        duration: 10000,
      });
    },
    onSuccess: (data) => {
      setGeneratedPrediction(data);
      toast.success("Prediction generated successfully");
    },
  });

  return (
    <Button
      onClick={() => generatePredictionMutation(selectedAsset)}
      disabled={isGeneratingPrediction || !selectedAsset}
      className="flex items-center gap-2"
    >
      {isGeneratingPrediction ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : (
        <Sparkles className="h-4 w-4" />
      )}
      {isGeneratingPrediction ? "Generating..." : "Generate Prediction"}
    </Button>
  );
};
