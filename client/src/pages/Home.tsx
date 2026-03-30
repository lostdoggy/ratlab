import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ExperimentLibrary } from "@/components/ExperimentLibrary";
import { Plus, Beaker } from "lucide-react";
import { useLocation } from "wouter";
import type { PreConfiguredExperiment } from "@shared/schema";
import ExperimentRunner from "./ExperimentRunner";

export default function Home() {
  const [, setLocation] = useLocation();
  const [selectedExperiment, setSelectedExperiment] = useState<PreConfiguredExperiment | null>(null);

  if (selectedExperiment) {
    return (
      <ExperimentRunner 
        initialConfig={selectedExperiment.config} 
        canModify={true}
        onBack={() => setSelectedExperiment(null)}
      />
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-md bg-primary flex items-center justify-center">
                <Beaker className="w-6 h-6 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-2xl font-display font-bold">Virtual Rat Laboratory</h1>
                <p className="text-sm text-muted-foreground">
                  Interactive Behavioral Conditioning Simulator
                </p>
              </div>
            </div>
            <Button
              onClick={() => setLocation("/custom")}
              className="gap-2"
              data-testid="button-custom-experiment"
            >
              <Plus className="w-4 h-4" />
              Create Custom Experiment
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <ExperimentLibrary onSelectExperiment={setSelectedExperiment} />
      </main>

      <footer className="border-t bg-card mt-16">
        <div className="container mx-auto px-4 py-6">
          <p className="text-sm text-muted-foreground text-center">
            Virtual Rat Lab - Teaching behavioral psychology through interactive simulations
          </p>
        </div>
      </footer>
    </div>
  );
}
