import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Play, Pause, RotateCcw, Save, Carrot, ChevronRight, Zap } from "lucide-react";
import type { ExperimentConfig, ReinforcementSchedule } from "@shared/schema";

interface ExperimentControlsProps {
  isRunning: boolean;
  isPaused: boolean;
  config: ExperimentConfig;
  onStart: () => void;
  onPause: () => void;
  onReset: () => void;
  onSave: () => void;
  onDeliverFood?: () => void;
  onDeliverShock?: () => void;
  onConfigChange: (config: ExperimentConfig) => void;
  canModify: boolean;
  shapingStage?: number;
  onAdvanceShapingStage?: () => void;
  viTimerReady?: boolean;
  viTimeRemaining?: number;
}

export function ExperimentControls({
  isRunning,
  isPaused,
  config,
  onStart,
  onPause,
  onReset,
  onSave,
  onDeliverFood,
  onDeliverShock,
  onConfigChange,
  canModify,
  viTimerReady,
  viTimeRemaining
}: ExperimentControlsProps) {
  const updateParameter = (key: string, value: any) => {
    onConfigChange({
      ...config,
      parameters: {
        ...config.parameters,
        [key]: value
      }
    });
  };

  const showScheduleControls = config.type.startsWith("operant") || config.type === "extinction";
  const showToneControls = config.type === "classical_conditioning" || config.type === "blocking";
  const showDiscriminationControls = config.type === "discrimination";
  const showShapingControls = config.type === "shaping";
  const showScentControls = config.type === "scent_detection";

  return (
    <Card className="p-6">
      <div className="space-y-6">
        <div>
          <h3 className="text-lg font-semibold mb-4">Experiment Controls</h3>
          
          <div className="flex flex-wrap gap-2">
            {!isRunning ? (
              <Button
                onClick={onStart}
                className="gap-2"
                data-testid="button-start"
              >
                <Play className="w-4 h-4" />
                Start Experiment
              </Button>
            ) : (
              <Button
                onClick={onPause}
                variant="secondary"
                className="gap-2"
                data-testid="button-pause"
              >
                <Pause className="w-4 h-4" />
                {isPaused ? "Resume" : "Pause"}
              </Button>
            )}
            
            {isRunning && !isPaused && onDeliverFood && config.type !== "cer" && (
              <Button
                onClick={onDeliverFood}
                variant="default"
                className="gap-2"
                data-testid="button-deliver-food"
              >
                <Carrot className="w-4 h-4" />
                Deliver Food
              </Button>
            )}
            
            {isRunning && !isPaused && config.type === "cer" && (
              <>
                {onDeliverFood && (
                  <Button
                    onClick={onDeliverFood}
                    variant="default"
                    className="gap-2"
                    data-testid="button-deliver-food"
                  >
                    <Carrot className="w-4 h-4" />
                    Deliver Food
                  </Button>
                )}
                {onDeliverShock && (
                  <Button
                    onClick={onDeliverShock}
                    variant="destructive"
                    className="gap-2"
                    data-testid="button-deliver-shock"
                  >
                    <Zap className="w-4 h-4" />
                    Deliver Shock
                  </Button>
                )}
              </>
            )}
            
            <Button
              onClick={onReset}
              variant="outline"
              className="gap-2"
              data-testid="button-reset"
            >
              <RotateCcw className="w-4 h-4" />
              Reset
            </Button>
            
            <Button
              onClick={onSave}
              variant="outline"
              className="gap-2"
              disabled={!isRunning && !isPaused}
              data-testid="button-save"
            >
              <Save className="w-4 h-4" />
              Save Session
            </Button>
          </div>
        </div>

        {config.type === "cer" && isRunning && !isPaused && (
          <div className="pt-4 border-t">
            <div className="flex items-center gap-3">
              <span className="text-sm font-medium">VI Timer:</span>
              <div 
                className={`px-4 py-2 rounded-md font-mono text-lg font-bold transition-colors ${
                  viTimerReady 
                    ? "bg-green-500 text-white animate-pulse" 
                    : "bg-muted text-muted-foreground"
                }`}
                data-testid="vi-timer-display"
              >
                {viTimerReady ? "READY - Reinforce next press!" : `${viTimeRemaining ?? 0}s`}
              </div>
              {viTimerReady && (
                <Badge className="bg-green-600">Reinforcement Available</Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              When the timer turns green, click "Deliver Food" after the next lever press
            </p>
          </div>
        )}

        {canModify && (
          <div className="space-y-4 pt-4 border-t">
            <h4 className="font-medium text-sm">Parameters</h4>

            {showScheduleControls && (
              <div className="space-y-3">
                <div className="space-y-2">
                  <Label htmlFor="schedule" className="text-sm">Reinforcement Schedule</Label>
                  <Select
                    value={config.parameters?.schedule || "continuous"}
                    onValueChange={(value) => updateParameter("schedule", value as ReinforcementSchedule)}
                    disabled={isRunning}
                  >
                    <SelectTrigger id="schedule" data-testid="select-schedule">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="continuous">Continuous (CRF)</SelectItem>
                      <SelectItem value="fixed_ratio">Fixed Ratio (FR)</SelectItem>
                      <SelectItem value="variable_ratio">Variable Ratio (VR)</SelectItem>
                      <SelectItem value="fixed_interval">Fixed Interval (FI)</SelectItem>
                      <SelectItem value="variable_interval">Variable Interval (VI)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {(config.parameters?.schedule === "fixed_ratio" || config.parameters?.schedule === "variable_ratio") && (
                  <div className="space-y-2">
                    <Label htmlFor="ratio" className="text-sm">
                      Ratio (responses per reinforcement)
                    </Label>
                    <Input
                      id="ratio"
                      type="number"
                      min="1"
                      max="100"
                      value={config.parameters?.ratio || 5}
                      onChange={(e) => updateParameter("ratio", parseInt(e.target.value))}
                      disabled={isRunning}
                      data-testid="input-ratio"
                    />
                  </div>
                )}

                {(config.parameters?.schedule === "fixed_interval" || config.parameters?.schedule === "variable_interval") && (
                  <div className="space-y-2">
                    <Label htmlFor="interval" className="text-sm">
                      Interval (milliseconds)
                    </Label>
                    <Input
                      id="interval"
                      type="number"
                      min="1000"
                      max="120000"
                      step="1000"
                      value={config.parameters?.interval || 30000}
                      onChange={(e) => updateParameter("interval", parseInt(e.target.value))}
                      disabled={isRunning}
                      data-testid="input-interval"
                    />
                    <p className="text-xs text-muted-foreground">
                      {((config.parameters?.interval || 30000) / 1000).toFixed(0)}s
                    </p>
                  </div>
                )}
              </div>
            )}

            {showToneControls && (
              <div className="space-y-3">
                <div className="space-y-2">
                  <Label htmlFor="tone-duration" className="text-sm">
                    Tone Duration (ms)
                  </Label>
                  <Input
                    id="tone-duration"
                    type="number"
                    min="500"
                    max="10000"
                    step="500"
                    value={config.parameters?.tone_duration || 2000}
                    onChange={(e) => updateParameter("tone_duration", parseInt(e.target.value))}
                    disabled={isRunning}
                    data-testid="input-tone-duration"
                  />
                </div>
              </div>
            )}

            {showDiscriminationControls && (
              <div className="space-y-3">
                <div className="space-y-2">
                  <Label htmlFor="stimulus-a" className="text-sm">
                    Stimulus A (S+)
                  </Label>
                  <Input
                    id="stimulus-a"
                    type="text"
                    value={config.parameters?.stimulus_a || "light"}
                    onChange={(e) => updateParameter("stimulus_a", e.target.value)}
                    disabled={isRunning}
                    data-testid="input-stimulus-a"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="stimulus-b" className="text-sm">
                    Stimulus B (S-)
                  </Label>
                  <Input
                    id="stimulus-b"
                    type="text"
                    value={config.parameters?.stimulus_b || "dark"}
                    onChange={(e) => updateParameter("stimulus_b", e.target.value)}
                    disabled={isRunning}
                    data-testid="input-stimulus-b"
                  />
                </div>
              </div>
            )}

            {showShapingControls && (
              <div className="space-y-2">
                <Label htmlFor="target-behavior" className="text-sm">
                  Target Behavior
                </Label>
                <Input
                  id="target-behavior"
                  type="text"
                  value={config.parameters?.target_behavior || "lever_press_sequence"}
                  onChange={(e) => updateParameter("target_behavior", e.target.value)}
                  disabled={isRunning}
                  data-testid="input-target-behavior"
                />
              </div>
            )}

            {showScentControls && (
              <div className="space-y-2">
                <Label className="text-sm">
                  Number of Scent Locations
                </Label>
                <Input
                  type="number"
                  min="1"
                  max="10"
                  value={config.parameters?.scent_locations?.length || 3}
                  onChange={(e) => {
                    const count = parseInt(e.target.value);
                    updateParameter("scent_locations", Array.from({ length: count }, (_, i) => i));
                  }}
                  disabled={isRunning}
                  data-testid="input-scent-count"
                />
              </div>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}
