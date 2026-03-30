import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Info, CheckCircle2, AlertCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { preConfiguredExperiments } from "@/lib/experiments";

interface LabAssistantProps {
  experimentId: string;
  statistics: {
    totalResponses: number;
    reinforcements: number;
    latency: number;
    accuracy: number;
  };
  events: any[];
}

export function LabAssistant({ experimentId, statistics, events }: LabAssistantProps) {
  const [stage, setStage] = useState<string>("Introduction");
  const [feedback, setFeedback] = useState<string[]>([]);

  useEffect(() => {
    const experiment = preConfiguredExperiments.find(e => e.name === experimentId);
    if (experiment) {
      // Pre-load instructions and clear old feedback
      setFeedback([experiment.description]);
      setStage("Introduction");
    }
  }, [experimentId]);

  useEffect(() => {
    const lastEvent = events[events.length - 1];
    if (!lastEvent) return; // Don't process empty events list

    const newFeedback: string[] = [];

    // Shaping Logic
    if (experimentId.toLowerCase().includes("shaping")) {
      if (statistics.reinforcements < 5) {
        setStage("Stage 1: Approach");
        newFeedback.push("Focus on reinforcing the rat only when it moves closer to the lever.");
      } else if (statistics.reinforcements < 15) {
        setStage("Stage 2: Touch");
        newFeedback.push("Great! Now only reinforce when the rat's nose or paw touches the lever.");
      } else {
        setStage("Stage 3: Press");
        newFeedback.push("Excellent. The rat is ready for the final step. Only reinforce actual lever presses.");
      }
    }

    // Timing Feedback (for all experiments)
    if (lastEvent?.type === "learning_event") {
      const latency = lastEvent.value?.latency || 0;
      if (latency > 2000) {
        newFeedback.push("Warning: Your reinforcement was too late (>2s). The rat might not associate the behavior with the food.");
      } else if (latency < 1000) {
        newFeedback.push("Perfect timing! This swift reinforcement strongly builds the association.");
      } else {
        newFeedback.push("Good timing! The rat is starting to make the connection.");
      }
    }

    // Extinction Feedback
    if (lastEvent?.type === "extinction_event") {
      const prevRate = Math.round((lastEvent.value?.previousRate || 0) * 100);
      const newRate = Math.round((lastEvent.value?.newRate || 0) * 100);
      newFeedback.push(`Warning: Extinction occurring! The tone was not followed by food. CR probability decreased from ${prevRate}% to ${newRate}%. The rat is \"unlearning\" the association.`);
      setStage("Extinction Phase");
    }

    // Stimulus Control Logic
    if (experimentId.toLowerCase().includes("stimulus control")) {
      const yellowEvents = events.filter(e => e.type === "stimulus_a").length;
      if (yellowEvents > 0) {
        setStage("Discrimination Training");
        if (statistics.accuracy < 50 && statistics.totalResponses > 10) {
          newFeedback.push("Tip: Make sure you never reinforce during the blue light (S-). Be patient!");
        }
      }
    }

    if (newFeedback.length > 0) {
      setFeedback(prev => [...newFeedback, ...prev].slice(0, 5));
    }
  }, [events, experimentId, statistics]);

  return (
    <Card className="h-full">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <Info className="w-4 h-4 text-primary" />
          Lab Assistant: {stage}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[350px] pr-4">
          <div className="space-y-3">
            {feedback.length === 0 ? (
              <p className="text-sm text-muted-foreground italic">
                Awaiting your first actions to provide guidance...
              </p>
            ) : (
              feedback.map((msg, i) => (
                <div key={i} className="flex gap-2 text-sm items-start">
                  {msg.includes("Warning") ? (
                    <AlertCircle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0 mt-0.5" />
                  )}
                  <div className="whitespace-pre-wrap">{msg}</div>
                </div>
              ))
            )}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
