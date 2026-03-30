import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Play, BookOpen } from "lucide-react";
import { preConfiguredExperiments } from "@/lib/experiments";
import type { PreConfiguredExperiment } from "@shared/schema";
import { useState } from "react";
import { cn } from "@/lib/utils";

interface ExperimentLibraryProps {
  onSelectExperiment: (experiment: PreConfiguredExperiment) => void;
}

export function ExperimentLibrary({ onSelectExperiment }: ExperimentLibraryProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const getTypeColor = (type: string): "default" | "secondary" => {
    if (type.startsWith("operant")) return "default";
    if (type === "classical_conditioning") return "secondary";
    return "secondary";
  };

  const getTypeLabel = (type: string): string => {
    const labels: Record<string, string> = {
      classical_conditioning: "Classical",
      operant_fr: "Operant FR",
      operant_vr: "Operant VR",
      operant_fi: "Operant FI",
      operant_vi: "Operant VI",
      extinction: "Extinction",
      spontaneous_recovery: "Recovery",
      discrimination: "Discrimination",
      shaping: "Shaping",
      scent_detection: "Detection"
    };
    return labels[type] || type;
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-display font-bold mb-2">Pre-Configured Experiments</h2>
        <p className="text-muted-foreground">
          Choose from curated lab modules designed to teach key conditioning principles
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {preConfiguredExperiments.map((experiment) => {
          const isExpanded = expandedId === experiment.id;
          return (
            <Card
              key={experiment.id}
              className="p-6 hover-elevate cursor-pointer transition-all h-fit"
              onClick={() => onSelectExperiment(experiment)}
              data-testid={`card-experiment-${experiment.id}`}
            >
              <div className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <Badge variant={getTypeColor(experiment.type)} className="text-xs">
                      {getTypeLabel(experiment.type)}
                    </Badge>
                    <BookOpen className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                  </div>
                  <h3 className="font-semibold text-base leading-tight">{experiment.name}</h3>
                  <p className={cn(
                    "text-sm text-muted-foreground",
                    !isExpanded && "line-clamp-2"
                  )}>
                    {experiment.description}
                  </p>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground">Learning Objectives:</p>
                  <ul className="text-xs text-muted-foreground space-y-1">
                    {experiment.learningObjectives.map((objective, idx) => (
                      <li key={idx} className={cn(
                        "flex items-start gap-1.5",
                        idx >= 2 && !isExpanded && "hidden"
                      )}>
                        <span className="text-primary mt-0.5">•</span>
                        <span className={cn(!isExpanded && "line-clamp-1")}>{objective}</span>
                      </li>
                    ))}
                    {experiment.learningObjectives.length > 2 && (
                      <li 
                        className="text-primary hover:underline cursor-pointer font-medium"
                        onClick={(e) => {
                          e.stopPropagation();
                          setExpandedId(isExpanded ? null : experiment.id);
                        }}
                      >
                        {isExpanded ? "Show less" : `+${experiment.learningObjectives.length - 2} more`}
                      </li>
                    )}
                  </ul>
                </div>

                <Button
                  className="w-full gap-2"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectExperiment(experiment);
                  }}
                  data-testid={`button-start-${experiment.id}`}
                >
                  <Play className="w-3.5 h-3.5" />
                  Start Lab
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
