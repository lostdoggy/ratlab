import { Card } from "@/components/ui/card";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import type { SessionEvent } from "@shared/schema";
import { useMemo } from "react";

interface DataVisualizationProps {
  events: SessionEvent[];
  statistics: {
    totalResponses: number;
    reinforcements: number;
    responseRate: number;
    correctResponses?: number;
    incorrectResponses?: number;
    latency?: number;
    accuracy?: number;
  };
  experimentType?: string;
  learningRate?: number; // Current CR probability for classical conditioning
}

export function DataVisualization({ events, statistics, experimentType = "", learningRate = 0.1 }: DataVisualizationProps) {
  // Determine if this is a respondent (classical) conditioning experiment
  const isRespondent = experimentType === "classical_conditioning" || experimentType === "spontaneous_recovery" || experimentType === "blocking";
  const isCER = experimentType === "cer";
  
  // Calculate cumulative data with paradigm-appropriate event tracking
  const cumulativeData = useMemo(() => {
    let cumulativeResponses = 0;
    let cumulativeReinforcements = 0;
    const data: Array<{ time: number; responses: number; reinforcements: number }> = [];

    events.forEach((event) => {
      if (isRespondent) {
        // For classical conditioning: count CR events as "responses" and US deliveries
        if (event.type === "conditioned_response") {
          cumulativeResponses++;
        }
        // Only count "food" events to avoid double-counting with manual_reinforcement
        if (event.type === "food") {
          cumulativeReinforcements++;
        }
      } else {
        // For operant: count lever presses and reinforcements
        if (event.type === "response" || event.type === "correct_response" || event.type === "incorrect_response") {
          cumulativeResponses++;
        }
        if (event.type === "reinforcement" || event.type === "food" || event.type === "manual_reinforcement") {
          cumulativeReinforcements++;
        }
      }
      
      // Sample every 5 events to keep chart readable
      if (data.length === 0 || events.indexOf(event) % 5 === 0) {
        data.push({
          time: event.timestamp / 1000,
          responses: cumulativeResponses,
          reinforcements: cumulativeReinforcements
        });
      }
    });

    return data;
  }, [events, isRespondent]);

  // Calculate response rate by time bins (paradigm-appropriate)
  const responseRateData = useMemo(() => {
    if (events.length === 0) return [];

    const binSize = 10000; // 10 second bins
    const bins = new Map<number, number>();

    events.forEach((event) => {
      if (isRespondent) {
        // For classical conditioning: track CR events
        if (event.type === "conditioned_response") {
          const bin = Math.floor(event.timestamp / binSize);
          bins.set(bin, (bins.get(bin) || 0) + 1);
        }
      } else {
        // For operant: track lever presses
        if (event.type === "response" || event.type === "correct_response" || event.type === "incorrect_response") {
          const bin = Math.floor(event.timestamp / binSize);
          bins.set(bin, (bins.get(bin) || 0) + 1);
        }
      }
    });

    return Array.from(bins.entries())
      .map(([bin, count]) => ({
        time: bin * binSize / 1000,
        rate: (count / binSize) * 60000 // responses per minute
      }))
      .slice(0, 20); // Limit to first 20 bins
  }, [events, isRespondent]);

  // Calculate CER suppression ratio statistics
  const cerStats = useMemo(() => {
    if (!isCER) return null;
    
    const suppressionEvents = events.filter(e => e.type === "suppression_ratio");
    const preCsResponses = events.filter(e => e.type === "response_pre_cs").length;
    const duringCsResponses = events.filter(e => e.type === "response_during_cs").length;
    const totalResponses = events.filter(e => e.type === "response").length;
    
    // Calculate average suppression ratio across trials
    let avgSuppressionRatio = 0.5; // Default (no suppression)
    if (suppressionEvents.length > 0) {
      const ratios = suppressionEvents.map(e => e.value?.ratio ?? 0.5);
      avgSuppressionRatio = ratios.reduce((a, b) => a + b, 0) / ratios.length;
    }
    
    // Calculate response rates (assuming ~20s between tones, 2s tone duration)
    const totalDuration = events.length > 0 ? events[events.length - 1].timestamp : 1;
    const preCsRate = preCsResponses > 0 ? (preCsResponses / totalDuration) * 1000 * 60 : 0;
    const duringCsRate = duringCsResponses > 0 ? (duringCsResponses / totalDuration) * 1000 * 60 : 0;
    
    return {
      avgSuppressionRatio,
      preCsResponses,
      duringCsResponses,
      totalResponses,
      preCsRate: preCsRate.toFixed(1),
      duringCsRate: duringCsRate.toFixed(1),
      trials: suppressionEvents.length
    };
  }, [events, isCER]);

  return (
    <div className="space-y-4">
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4">Session Statistics</h3>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">
              {isRespondent ? "CS Presentations" : "Total Responses"}
            </p>
            <p className="text-2xl font-bold" data-testid="stat-total-responses">{statistics.totalResponses}</p>
          </div>
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">
              {isRespondent ? "US Deliveries (Trials)" : "Reinforcements"}
            </p>
            <p className="text-2xl font-bold" data-testid="stat-reinforcements">{statistics.reinforcements}</p>
          </div>
          <div className="space-y-1">
            <p className="text-sm text-muted-foreground">
              {isRespondent ? "CR Rate" : "Response Rate"}
            </p>
            <p className="text-2xl font-bold" data-testid="stat-response-rate">
              {statistics.responseRate.toFixed(1)}
              <span className="text-sm font-normal text-muted-foreground ml-1">/min</span>
            </p>
          </div>
          {statistics.latency !== undefined && statistics.latency > 0 && (
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Avg Latency</p>
              <p className="text-2xl font-bold" data-testid="stat-latency">
                {(statistics.latency / 1000).toFixed(2)}
                <span className="text-sm font-normal text-muted-foreground ml-1">sec</span>
              </p>
            </div>
          )}
          {!isRespondent && statistics.correctResponses !== undefined && (statistics.correctResponses > 0 || (statistics.incorrectResponses ?? 0) > 0) ? (
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Accuracy</p>
              <p className="text-2xl font-bold" data-testid="stat-accuracy">
                {(statistics.accuracy ?? 0).toFixed(1)}
                <span className="text-sm font-normal text-muted-foreground ml-1">%</span>
              </p>
            </div>
          ) : null}
          {isRespondent && (
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">CR Probability</p>
              <p className="text-2xl font-bold" data-testid="stat-cr-probability">
                {Math.min(100, Math.round(learningRate * 100))}
                <span className="text-sm font-normal text-muted-foreground ml-1">%</span>
              </p>
            </div>
          )}
          {isCER && (
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Fear CR Probability</p>
              <p className="text-2xl font-bold" data-testid="stat-fear-probability">
                {Math.min(100, Math.round(learningRate * 100))}
                <span className="text-sm font-normal text-muted-foreground ml-1">%</span>
              </p>
            </div>
          )}
        </div>
      </Card>

      {isCER && cerStats && (
        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4">Suppression Ratio Analysis</h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Pre-CS Response Rate</p>
              <p className="text-2xl font-bold" data-testid="stat-pre-cs-rate">
                {cerStats.preCsRate}
                <span className="text-sm font-normal text-muted-foreground ml-1">/min</span>
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">During-CS Response Rate</p>
              <p className="text-2xl font-bold" data-testid="stat-during-cs-rate">
                {cerStats.duringCsRate}
                <span className="text-sm font-normal text-muted-foreground ml-1">/min</span>
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Avg Suppression Ratio</p>
              <p className="text-2xl font-bold" data-testid="stat-suppression-ratio">
                {cerStats.avgSuppressionRatio.toFixed(2)}
                <span className="text-sm font-normal text-muted-foreground ml-1">
                  {cerStats.avgSuppressionRatio < 0.3 ? "(strong suppression)" : 
                   cerStats.avgSuppressionRatio < 0.45 ? "(moderate)" : "(minimal)"}
                </span>
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">CS-US Trials</p>
              <p className="text-2xl font-bold" data-testid="stat-cer-trials">
                {cerStats.trials}
              </p>
            </div>
          </div>
          <p className="text-xs text-muted-foreground mt-4">
            Suppression Ratio = During-CS / (Pre-CS + During-CS). 
            Ratio of 0.5 = no suppression. Ratio approaching 0 = complete suppression (fear).
          </p>
        </Card>
      )}

      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4">Cumulative Record</h3>
        <ResponsiveContainer width="100%" height={250}>
          <LineChart data={cumulativeData}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis
              dataKey="time"
              stroke="hsl(var(--muted-foreground))"
              fontSize={12}
              tickFormatter={(value) => `${value.toFixed(0)}s`}
            />
            <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
            <Tooltip
              contentStyle={{
                backgroundColor: "hsl(var(--popover))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "6px"
              }}
            />
            <Line
              type="monotone"
              dataKey="responses"
              stroke="hsl(var(--chart-1))"
              strokeWidth={2}
              dot={false}
              name={isRespondent ? "CR Events" : "Responses"}
            />
            <Line
              type="stepAfter"
              dataKey="reinforcements"
              stroke="hsl(var(--chart-2))"
              strokeWidth={2}
              dot={false}
              name={isRespondent ? "US Deliveries" : "Reinforcements"}
            />
          </LineChart>
        </ResponsiveContainer>
      </Card>

      {responseRateData.length > 0 && (
        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-4">Response Rate Over Time</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={responseRateData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis
                dataKey="time"
                stroke="hsl(var(--muted-foreground))"
                fontSize={12}
                tickFormatter={(value) => `${value.toFixed(0)}s`}
              />
              <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} label={{ value: "Responses/min", angle: -90, position: "insideLeft" }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "hsl(var(--popover))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "6px"
                }}
              />
              <Bar dataKey="rate" fill="hsl(var(--chart-3))" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      )}
    </div>
  );
}
