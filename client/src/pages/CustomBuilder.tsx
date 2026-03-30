import { useState } from "react";
import { useLocation } from "wouter";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, ArrowRight, Play } from "lucide-react";
import { experimentTypes, type ExperimentType, type ExperimentConfig } from "@shared/schema";
import ExperimentRunner from "./ExperimentRunner";

export default function CustomBuilder() {
  const [, setLocation] = useLocation();
  const [step, setStep] = useState(1);
  const [showRunner, setShowRunner] = useState(false);
  const [config, setConfig] = useState<ExperimentConfig>({
    type: "operant_fr",
    name: "",
    description: "",
    parameters: {
      schedule: "fixed_ratio",
      ratio: 5
    }
  });

  const handleTypeChange = (type: ExperimentType) => {
    const defaultParams: Record<string, any> = {
      classical_conditioning: { tone_duration: 2000, food_pairing: true },
      operant_fr: { schedule: "fixed_ratio", ratio: 5 },
      operant_vr: { schedule: "variable_ratio", ratio: 10 },
      operant_fi: { schedule: "fixed_interval", interval: 30000 },
      operant_vi: { schedule: "variable_interval", interval: 20000 },
      extinction: { schedule: "continuous" },
      spontaneous_recovery: { schedule: "continuous" },
      discrimination: { stimulus_a: "light", stimulus_b: "dark" },
      shaping: { target_behavior: "lever_press_sequence" },
      scent_detection: { scent_locations: [0, 1, 2] }
    };

    setConfig({
      ...config,
      type,
      parameters: defaultParams[type] || {}
    });
  };

  const updateParameter = (key: string, value: any) => {
    setConfig({
      ...config,
      parameters: {
        ...config.parameters,
        [key]: value
      }
    });
  };

  const handleLaunch = () => {
    if (!config.name) {
      config.name = `Custom ${config.type} Experiment`;
    }
    setShowRunner(true);
  };

  if (showRunner) {
    return <ExperimentRunner initialConfig={config} canModify={false} />;
  }

  const getTypeLabel = (type: string): string => {
    const labels: Record<string, string> = {
      classical_conditioning: "Classical Conditioning",
      operant_fr: "Operant - Fixed Ratio",
      operant_vr: "Operant - Variable Ratio",
      operant_fi: "Operant - Fixed Interval",
      operant_vi: "Operant - Variable Interval",
      extinction: "Extinction",
      spontaneous_recovery: "Spontaneous Recovery",
      discrimination: "Stimulus Discrimination",
      shaping: "Behavior Shaping",
      scent_detection: "Scent Detection Training"
    };
    return labels[type] || type;
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setLocation("/")}
              className="gap-2"
              data-testid="button-back"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Library
            </Button>
            <div>
              <h1 className="text-xl font-display font-bold">Custom Experiment Builder</h1>
              <p className="text-sm text-muted-foreground">Design your own conditioning experiment</p>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-3xl">
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex gap-2">
              {[1, 2, 3].map((s) => (
                <div
                  key={s}
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                    s === step
                      ? "bg-primary text-primary-foreground"
                      : s < step
                      ? "bg-primary/20 text-primary"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {s}
                </div>
              ))}
            </div>
            <p className="text-sm text-muted-foreground">
              Step {step} of 3
            </p>
          </div>

          {step === 1 && (
            <Card className="p-6">
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-semibold mb-2">Choose Experiment Type</h2>
                  <p className="text-sm text-muted-foreground">
                    Select the type of conditioning experiment you want to create
                  </p>
                </div>

                <div className="space-y-3">
                  <Label htmlFor="experiment-type">Experiment Type</Label>
                  <Select
                    value={config.type}
                    onValueChange={handleTypeChange}
                  >
                    <SelectTrigger id="experiment-type" data-testid="select-experiment-type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {experimentTypes.map((type) => (
                        <SelectItem key={type} value={type}>
                          {getTypeLabel(type)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-3">
                  <Label htmlFor="experiment-name">Experiment Name</Label>
                  <Input
                    id="experiment-name"
                    value={config.name}
                    onChange={(e) => setConfig({ ...config, name: e.target.value })}
                    placeholder="My Custom Experiment"
                    data-testid="input-experiment-name"
                  />
                </div>

                <div className="space-y-3">
                  <Label htmlFor="experiment-description">Description (Optional)</Label>
                  <Textarea
                    id="experiment-description"
                    value={config.description || ""}
                    onChange={(e) => setConfig({ ...config, description: e.target.value })}
                    placeholder="Describe the purpose and goals of this experiment..."
                    rows={3}
                    data-testid="textarea-description"
                  />
                </div>
              </div>
            </Card>
          )}

          {step === 2 && (
            <Card className="p-6">
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-semibold mb-2">Configure Parameters</h2>
                  <p className="text-sm text-muted-foreground">
                    Set up the specific parameters for your experiment
                  </p>
                </div>

                {config.type.startsWith("operant") && (
                  <div className="space-y-4">
                    <div className="space-y-3">
                      <Label htmlFor="schedule">Reinforcement Schedule</Label>
                      <Select
                        value={config.parameters?.schedule || "continuous"}
                        onValueChange={(value) => updateParameter("schedule", value)}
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
                      <div className="space-y-3">
                        <Label htmlFor="ratio">Ratio Value</Label>
                        <Input
                          id="ratio"
                          type="number"
                          min="1"
                          max="100"
                          value={config.parameters?.ratio || 5}
                          onChange={(e) => updateParameter("ratio", parseInt(e.target.value))}
                          data-testid="input-ratio"
                        />
                      </div>
                    )}

                    {(config.parameters?.schedule === "fixed_interval" || config.parameters?.schedule === "variable_interval") && (
                      <div className="space-y-3">
                        <Label htmlFor="interval">Interval (seconds)</Label>
                        <Input
                          id="interval"
                          type="number"
                          min="1"
                          max="120"
                          value={(config.parameters?.interval || 30000) / 1000}
                          onChange={(e) => updateParameter("interval", parseInt(e.target.value) * 1000)}
                          data-testid="input-interval"
                        />
                      </div>
                    )}
                  </div>
                )}

                {config.type === "classical_conditioning" && (
                  <div className="space-y-3">
                    <Label htmlFor="tone-duration">Tone Duration (milliseconds)</Label>
                    <Input
                      id="tone-duration"
                      type="number"
                      min="500"
                      max="10000"
                      step="500"
                      value={config.parameters?.tone_duration || 2000}
                      onChange={(e) => updateParameter("tone_duration", parseInt(e.target.value))}
                      data-testid="input-tone-duration"
                    />
                  </div>
                )}

                {config.type === "discrimination" && (
                  <div className="space-y-4">
                    <div className="space-y-3">
                      <Label htmlFor="stimulus-a">Stimulus A (S+)</Label>
                      <Input
                        id="stimulus-a"
                        value={config.parameters?.stimulus_a || "light"}
                        onChange={(e) => updateParameter("stimulus_a", e.target.value)}
                        data-testid="input-stimulus-a"
                      />
                    </div>
                    <div className="space-y-3">
                      <Label htmlFor="stimulus-b">Stimulus B (S-)</Label>
                      <Input
                        id="stimulus-b"
                        value={config.parameters?.stimulus_b || "dark"}
                        onChange={(e) => updateParameter("stimulus_b", e.target.value)}
                        data-testid="input-stimulus-b"
                      />
                    </div>
                  </div>
                )}
              </div>
            </Card>
          )}

          {step === 3 && (
            <Card className="p-6">
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-semibold mb-2">Review & Launch</h2>
                  <p className="text-sm text-muted-foreground">
                    Review your experiment configuration before launching
                  </p>
                </div>

                <div className="space-y-4 p-4 bg-muted/50 rounded-md">
                  <div>
                    <p className="text-sm font-medium">Experiment Type</p>
                    <p className="text-sm text-muted-foreground">{getTypeLabel(config.type)}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium">Name</p>
                    <p className="text-sm text-muted-foreground">{config.name || "Unnamed Experiment"}</p>
                  </div>
                  {config.description && (
                    <div>
                      <p className="text-sm font-medium">Description</p>
                      <p className="text-sm text-muted-foreground">{config.description}</p>
                    </div>
                  )}
                  <div>
                    <p className="text-sm font-medium">Parameters</p>
                    <div className="text-sm text-muted-foreground space-y-1 mt-1">
                      {Object.entries(config.parameters || {}).map(([key, value]) => (
                        <p key={key}>
                          <span className="capitalize">{key.replace(/_/g, " ")}</span>: {String(value)}
                        </p>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </Card>
          )}

          <div className="flex justify-between">
            <Button
              variant="outline"
              onClick={() => setStep(step - 1)}
              disabled={step === 1}
              className="gap-2"
              data-testid="button-previous"
            >
              <ArrowLeft className="w-4 h-4" />
              Previous
            </Button>

            {step < 3 ? (
              <Button
                onClick={() => setStep(step + 1)}
                className="gap-2"
                data-testid="button-next"
              >
                Next
                <ArrowRight className="w-4 h-4" />
              </Button>
            ) : (
              <Button
                onClick={handleLaunch}
                className="gap-2"
                data-testid="button-launch"
              >
                <Play className="w-4 h-4" />
                Launch Experiment
              </Button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
