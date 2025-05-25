import { Button } from "@/components/ui/button";
import { List, Rocket, Sparkles } from "lucide-react";
import { useState } from "react";
import { AIPredictions } from "./components/AIPredictions";
import { AIPredictionsList } from "./components/AIPredictionsList";
import { GeneratePrediction } from "./components/GeneratePrediction";

interface AIPrediction {
  id: string;
  crypto_symbol: string;
  langfuse_trace_id: string;
  generated_at: string;
  risk_level: "low" | "medium" | "high";
  recommendation: "buy" | "sell" | "hold";
  summary: string;
}

function App() {
  const [currentView, setCurrentView] = useState<
    "single" | "list" | "generate"
  >("generate");
  const [selectedPrediction, setSelectedPrediction] =
    useState<AIPrediction | null>(null);

  const handlePredictionClick = (prediction: AIPrediction) => {
    setSelectedPrediction(prediction);
    setCurrentView("single");
  };

  const handleViewChange = (view: "single" | "list" | "generate") => {
    if (view !== "single") {
      setSelectedPrediction(null);
    }
    setCurrentView(view);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <header className="text-center mb-12">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Rocket className="h-12 w-12 text-primary" />
            <h1 className="text-4xl font-bold tracking-tight">
              Crypto Bro AI Predictions
            </h1>
          </div>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Get AI-powered trading recommendations for your favorite
            cryptocurrencies
          </p>
        </header>

        <main className="max-w-6xl mx-auto">
          <div className="flex gap-4 mb-8 justify-center flex-wrap">
            <Button
              variant={currentView === "list" ? "default" : "outline"}
              onClick={() => handleViewChange("list")}
              className="flex items-center gap-2"
            >
              <List className="h-4 w-4" />
              All Predictions
            </Button>
            <Button
              variant={currentView === "generate" ? "default" : "outline"}
              onClick={() => handleViewChange("generate")}
              className="flex items-center gap-2"
            >
              <Sparkles className="h-4 w-4" />
              Generate New
            </Button>
          </div>

          {currentView === "single" && (
            <AIPredictions
              selectedPrediction={selectedPrediction || undefined}
            />
          )}

          {currentView === "list" && (
            <AIPredictionsList onPredictionClick={handlePredictionClick} />
          )}

          {currentView === "generate" && <GeneratePrediction />}
        </main>
      </div>
    </div>
  );
}

export default App;
