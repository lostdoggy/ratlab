import { useState, useEffect, useCallback, useRef } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Send, HelpCircle, X, BookOpen, Target } from "lucide-react";
import { RatEnvironment } from "@/components/RatEnvironment";
import { ExperimentControls } from "@/components/ExperimentControls";
import { DataVisualization } from "@/components/DataVisualization";
import { ExportDialog } from "@/components/ExportDialog";
import { LabAssistant } from "@/components/LabAssistant";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { preConfiguredExperiments } from "@/lib/experiments";
import type { ExperimentConfig, SessionEvent, SessionData } from "@shared/schema";

interface ExperimentRunnerProps {
  initialConfig: ExperimentConfig;
  canModify?: boolean;
  onBack?: () => void;
}

export default function ExperimentRunner({ initialConfig, canModify = true, onBack }: ExperimentRunnerProps) {
  const [, setLocation] = useLocation();
  const [config, setConfig] = useState<ExperimentConfig>(initialConfig);
  const [isRunning, setIsRunning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [events, setEvents] = useState<SessionEvent[]>([]);
  const [sessionStartTime, setSessionStartTime] = useState(0);
  const [statistics, setStatistics] = useState({
    totalResponses: 0,
    reinforcements: 0,
    responseRate: 0,
    correctResponses: 0,
    incorrectResponses: 0,
    latency: 0,
    accuracy: 0,
  });
  const [latencies, setLatencies] = useState<number[]>([]);
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [instructionsOpen, setInstructionsOpen] = useState(false);
  const [currentSessionData, setCurrentSessionData] = useState<SessionData | null>(null);
  
  // Find the full experiment data including learning objectives
  const experimentData = preConfiguredExperiments.find(e => e.name === config.name);
  const [learningRates, setLearningRates] = useState({
    leverPress: 0.1,  // Base probability of autonomous lever pressing
    toneResponse: 0.1, // Conditioned response to tone
    stimulusResponse: 0.1 // Response to specific stimuli
  });
  const { toast } = useToast();

  const responseCountRef = useRef(0);
  const lastReinforcementRef = useRef(0);
  const intervalTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastIntervalTimeRef = useRef(0);
  const recentEventsRef = useRef<{ type: string; timestamp: number }[]>([]);
  const currentStimulusRef = useRef<'S+' | 'S-' | null>(null);
  const lastToneTimestampRef = useRef<number>(0);
  const toneReinforcedRef = useRef<boolean>(false);
  const learningRatesRef = useRef(learningRates);
  
  // Blocking experiment phase tracking
  const [blockingPhase, setBlockingPhase] = useState(1);
  const blockingPhaseRef = useRef(1);
  const blockingTrialCountRef = useRef(0);

  // CER-specific state for VI schedule and suppression ratio tracking
  const [viTimerReady, setViTimerReady] = useState(false);
  const [viTimeRemaining, setViTimeRemaining] = useState(60);
  const viIntervalStartRef = useRef<number>(0);
  const toneActiveRef = useRef<boolean>(false);
  const preToneResponsesRef = useRef<number>(0);
  const duringToneResponsesRef = useRef<number>(0);
  const preToneStartTimeRef = useRef<number>(0);
  
  // Keep ref in sync with state
  useEffect(() => {
    learningRatesRef.current = learningRates;
  }, [learningRates]);

  const addEvent = useCallback((type: SessionEvent["type"], value?: any) => {
    const now = Date.now();
    const event: SessionEvent = {
      timestamp: now - sessionStartTime,
      type,
      value
    };
    setEvents(prev => [...prev, event]);
    
    // Track recent events for learning (last 2 seconds)
    recentEventsRef.current.push({ type, timestamp: now });
    // Clean up events older than 10 seconds
    recentEventsRef.current = recentEventsRef.current.filter(
      e => now - e.timestamp < 10000
    );
    
    return event;
  }, [sessionStartTime]);

  const handleStart = () => {
    setIsRunning(true);
    setIsPaused(false);
    setSessionStartTime(Date.now());
    setEvents([]);
    responseCountRef.current = 0;
    lastReinforcementRef.current = 0;
    lastIntervalTimeRef.current = Date.now();
    recentEventsRef.current = [];
    setLearningRates({
      leverPress: 0.1,
      toneResponse: 0.1,
      stimulusResponse: 0.1
    });
    
    // Reset blocking-specific state
    setBlockingPhase(1);
    blockingPhaseRef.current = 1;
    blockingTrialCountRef.current = 0;

    // Reset CER-specific state
    setViTimerReady(false);
    setViTimeRemaining(config.parameters?.interval || 60);
    viIntervalStartRef.current = Date.now();
    toneActiveRef.current = false;
    preToneResponsesRef.current = 0;
    duringToneResponsesRef.current = 0;
    preToneStartTimeRef.current = Date.now();
    
    toast({
      title: "Experiment Started",
      description: `Running: ${config.name}`
    });
  };

  const handlePause = () => {
    setIsPaused(prev => !prev);
    toast({
      title: isPaused ? "Experiment Resumed" : "Experiment Paused"
    });
  };

  const handleReset = () => {
    setIsRunning(false);
    setIsPaused(false);
    setEvents([]);
    responseCountRef.current = 0;
    lastReinforcementRef.current = 0;
    setStatistics({
      totalResponses: 0,
      reinforcements: 0,
      responseRate: 0,
      correctResponses: 0,
      incorrectResponses: 0,
      latency: 0,
      accuracy: 0,
    });
    
    toast({
      title: "Experiment Reset"
    });
  };

  // Mutation for saving session
  const saveSessionMutation = useMutation<SessionData, Error, SessionData>({
    mutationFn: async (sessionData: SessionData) => {
      const response = await apiRequest("POST", "/api/sessions", sessionData);
      return await response.json();
    },
    onSuccess: (savedSession) => {
      setCurrentSessionData(savedSession);
      setExportDialogOpen(true);
      toast({
        title: "Session Saved",
        description: "Your experiment data has been saved successfully"
      });
    },
    onError: () => {
      toast({
        title: "Save Failed",
        description: "Could not save session data. Please try again.",
        variant: "destructive"
      });
    }
  });

  const handleSave = () => {
    const sessionData: SessionData = {
      experimentId: config.type,
      config,
      events,
      startTime: sessionStartTime,
      endTime: Date.now(),
      statistics
    };
    
    saveSessionMutation.mutate(sessionData);
  };

  const checkReinforcement = useCallback(() => {
    const schedule = config.parameters?.schedule || "continuous";
    const ratio = config.parameters?.ratio || 5;
    const interval = config.parameters?.interval || 30000;

    if (schedule === "continuous") {
      return true;
    } else if (schedule === "fixed_ratio") {
      const responsesSinceLastReinforcement = responseCountRef.current - lastReinforcementRef.current;
      return responsesSinceLastReinforcement >= ratio;
    } else if (schedule === "variable_ratio") {
      const avgRatio = ratio;
      const variableRatio = Math.floor(avgRatio * 0.5 + Math.random() * avgRatio);
      const responsesSinceLastReinforcement = responseCountRef.current - lastReinforcementRef.current;
      return responsesSinceLastReinforcement >= variableRatio;
    } else if (schedule === "fixed_interval") {
      const timeSinceLastReinforcement = Date.now() - lastIntervalTimeRef.current;
      return timeSinceLastReinforcement >= interval;
    } else if (schedule === "variable_interval") {
      const avgInterval = interval;
      const variableInterval = avgInterval * 0.5 + Math.random() * avgInterval;
      const timeSinceLastReinforcement = Date.now() - lastIntervalTimeRef.current;
      return timeSinceLastReinforcement >= variableInterval;
    }

    return false;
  }, [config]);

  const handleLeverPress = useCallback(() => {
    if (!isRunning || isPaused) return;

    responseCountRef.current++;

    // Track accuracy for discrimination and scent detection experiments
    if (config.type === "discrimination" || config.type === "scent_detection") {
      const currentStimulus = currentStimulusRef.current;
      if (currentStimulus === 'S+') {
        addEvent("correct_response");
      } else if (currentStimulus === 'S-') {
        addEvent("incorrect_response");
      } else {
        // During ITI (null), add generic response
        addEvent("response");
      }
    } else if (config.type === "cer") {
      // Track responses for suppression ratio calculation
      addEvent("response");
      if (toneActiveRef.current) {
        // Response during CS (tone)
        duringToneResponsesRef.current++;
        addEvent("response_during_cs");
      } else {
        // Response during pre-CS period
        preToneResponsesRef.current++;
        addEvent("response_pre_cs");
      }
    } else {
      // For other experiment types, add generic response
      addEvent("response");
    }

    // NOTE: Reinforcement is delivered ONLY manually via "Deliver Food" button
    // This allows students to practice proper timing and reinforcement schedules
    // No automatic reinforcement occurs
  }, [isRunning, isPaused, addEvent, config.type]);

  const handleDeliverFood = useCallback(() => {
    if (!isRunning || isPaused) return;

    // Check what happened in the last 2 seconds
    const now = Date.now();
    const recentEvents = recentEventsRef.current.filter(e => now - e.timestamp < 2000);

    // Determine what to reinforce based on experiment type and recent events
    const isOperant = config.type.startsWith("operant") || 
                      config.type === "extinction" || 
                      config.type === "shaping" ||
                      config.type === "discrimination" ||
                      config.type === "scent_detection";

    const isRespondent = config.type === "classical_conditioning" ||
                         config.type === "spontaneous_recovery" ||
                         config.type === "blocking";

    let reinforcementOccurred = false;
    let latency = 0;

    if (isOperant) {
      // Check if lever press occurred in last 2 seconds (any response type)
      const recentResponse = recentEvents.find(e => 
        e.type === "response" || e.type === "correct_response" || e.type === "incorrect_response"
      );
      if (recentResponse) {
        // Calculate latency (time between behavior and reinforcement)
        latency = now - recentResponse.timestamp;
        
        // Add reinforcement event only if behavior occurred
        addEvent("manual_reinforcement");
        addEvent("food");
        
        // Track latency
        setLatencies(prev => [...prev, latency]);
        
        // Increase lever press rate (learning!)
        const newRate = Math.min(0.9, learningRates.leverPress + 0.1);
        setLearningRates(prev => ({
          ...prev,
          leverPress: newRate
        }));
        reinforcementOccurred = true;
        addEvent("learning_event", { behavior: "lever_press", newRate, latency });
      }
    }

    if (isRespondent) {
      // For classical conditioning, ALWAYS deliver food (US) - this triggers the unconditioned response (drooling)
      // But learning only happens if tone (CS) was presented recently
      addEvent("manual_reinforcement");
      addEvent("food");
      
      const recentConditionedResponse = recentEvents.find(e => e.type === "conditioned_response");
      const recentTone = recentEvents.find(e => e.type === "tone");
      const recentLight = recentEvents.find(e => e.type === "light");
      const behaviorToReinforce = recentConditionedResponse || recentTone || recentLight;
      
      if (behaviorToReinforce) {
        latency = now - behaviorToReinforce.timestamp;
        setLatencies(prev => [...prev, latency]);
        reinforcementOccurred = true;

        if (recentTone || recentConditionedResponse) {
          // Mark tone as reinforced (prevents extinction)
          toneReinforcedRef.current = true;
          // Increase tone conditioning (normal rate)
          const newRate = Math.min(0.9, learningRates.toneResponse + 0.15);
          setLearningRates(prev => ({ ...prev, toneResponse: newRate }));
          const behaviorType = recentConditionedResponse ? "conditioned_response" : "tone";
          addEvent("learning_event", { behavior: behaviorType, newRate, latency });
        }

        // Blocking experiment: light gets very little conditioning when tone already predicts food
        if (config.type === "blocking" && recentLight) {
          const currentPhase = blockingPhaseRef.current;
          // Phase 2 (compound): light is BLOCKED — only ~0.02 per trial (vs 0.15 for tone)
          // Phase 3 (light only): no food is paired, so no increase here; food would be an error
          const lightIncrease = currentPhase === 2 ? 0.02 : (currentPhase === 3 ? 0.04 : 0);
          if (lightIncrease > 0) {
            const newLightRate = Math.min(0.3, learningRates.stimulusResponse + lightIncrease);
            setLearningRates(prev => ({ ...prev, stimulusResponse: newLightRate }));
            addEvent("learning_event", { behavior: "light", newRate: newLightRate, latency, blocked: currentPhase === 2 });
          }
        }
      }
    }

    // CER food delivery (for baseline operant responding)
    if (config.type === "cer") {
      // Check if lever press occurred in last 2 seconds
      const recentResponse = recentEvents.find(e => 
        e.type === "response" || e.type === "response_during_cs" || e.type === "response_pre_cs"
      );
      if (recentResponse && viTimerReady) {
        latency = now - recentResponse.timestamp;
        addEvent("manual_reinforcement");
        addEvent("food");
        setLatencies(prev => [...prev, latency]);
        
        // Increase lever press rate
        const newRate = Math.min(0.9, learningRates.leverPress + 0.1);
        setLearningRates(prev => ({ ...prev, leverPress: newRate }));
        reinforcementOccurred = true;
        addEvent("learning_event", { behavior: "lever_press", newRate, latency });
        
        // Reset VI timer
        setViTimerReady(false);
        viIntervalStartRef.current = Date.now();
        setViTimeRemaining(config.parameters?.interval || 60);
        
        toast({
          title: "Reinforcement Delivered",
          description: `Food delivered for lever press. Latency: ${latency}ms`,
          duration: 2000
        });
      } else if (!viTimerReady) {
        toast({
          title: "VI Timer Not Ready",
          description: "Wait for the green timer before reinforcing the next lever press.",
          variant: "default",
          duration: 2000
        });
      } else {
        toast({
          title: "No Recent Lever Press",
          description: "No lever press occurred in the last 2 seconds.",
          variant: "default",
          duration: 2000
        });
      }
      return;
    }

    // Provide feedback with correct terminology per paradigm
    const isRespondentExperiment = config.type === "classical_conditioning" || config.type === "spontaneous_recovery";
    
    if (isRespondentExperiment) {
      // Always show food delivered for classical conditioning
      if (reinforcementOccurred) {
        toast({
          title: "US Delivered (Food)",
          description: `Conditioning trial! CS-US pairing. Latency: ${latency}ms`,
          duration: 2000
        });
      } else {
        toast({
          title: "US Delivered (Food)",
          description: "Food delivered, but no recent tone (CS) - no learning occurs.",
          variant: "default",
          duration: 2000
        });
      }
    } else if (reinforcementOccurred) {
      toast({
        title: "Reinforcement Delivered",
        description: `The rat is learning! Latency: ${latency}ms`,
        duration: 2000
      });
    } else {
      toast({
        title: "No Reinforcement",
        description: "No recent behavior to reinforce (within 2 seconds).",
        variant: "default",
        duration: 2000
      });
    }
  }, [isRunning, isPaused, config.type, config.parameters?.interval, addEvent, learningRates, toast, setLatencies, viTimerReady]);

  // CER shock delivery handler (separate from food)
  const handleDeliverShock = useCallback(() => {
    if (!isRunning || isPaused || config.type !== "cer") return;

    const now = Date.now();
    const recentEvents = recentEventsRef.current.filter(e => now - e.timestamp < 2000);
    
    // ALWAYS deliver shock (US) - this triggers the unconditioned fear response
    addEvent("shock");
    
    const recentConditionedResponse = recentEvents.find(e => e.type === "fear_response");
    const recentTone = recentEvents.find(e => e.type === "tone");
    const behaviorToReinforce = recentConditionedResponse || recentTone;
    
    let reinforcementOccurred = false;
    let latency = 0;
    
    if (behaviorToReinforce) {
      latency = now - behaviorToReinforce.timestamp;
      toneReinforcedRef.current = true;
      setLatencies(prev => [...prev, latency]);
      
      // Increase fear response to tone
      const newRate = Math.min(0.9, learningRates.toneResponse + 0.15);
      setLearningRates(prev => ({ ...prev, toneResponse: newRate }));
      reinforcementOccurred = true;
      addEvent("learning_event", { behavior: "fear_conditioning", newRate, latency });
    }
    
    if (reinforcementOccurred) {
      toast({
        title: "US Delivered (Shock)",
        description: `Fear conditioning trial! CS-US pairing. Latency: ${latency}ms`,
        duration: 2000
      });
    } else {
      toast({
        title: "US Delivered (Shock)",
        description: "Shock delivered, but no recent tone (CS) - no learning occurs.",
        variant: "default",
        duration: 2000
      });
    }
  }, [isRunning, isPaused, config.type, addEvent, learningRates, toast, setLatencies]);

  // Classical conditioning automation - tone presentation only
  useEffect(() => {
    if (!isRunning || isPaused || config.type !== "classical_conditioning") return;

    const presentTone = () => {
      // Check if the PREVIOUS tone was reinforced - if not, extinction occurs
      if (lastToneTimestampRef.current > 0 && !toneReinforcedRef.current) {
        // Extinction: decrease conditioned response rate
        setLearningRates(prev => {
          const newRate = Math.max(0.05, prev.toneResponse - 0.08);
          if (prev.toneResponse > 0.1) {
            addEvent("extinction_event", { previousRate: prev.toneResponse, newRate });
          }
          return {
            ...prev,
            toneResponse: newRate
          };
        });
      }

      // Present tone (CS - Conditioned Stimulus)
      addEvent("tone");
      lastToneTimestampRef.current = Date.now();
      toneReinforcedRef.current = false; // Reset - will be set true if food is delivered

      // Rat may show conditioned response (salivation) based on learning
      // This happens quickly - the rat starts drooling when it hears the tone if it has learned the association
      setTimeout(() => {
        // Check if rat exhibits conditioned response based on current learning rate (use ref for latest value)
        const currentRate = learningRatesRef.current.toneResponse;
        if (Math.random() < currentRate) {
          addEvent("conditioned_response");
        }
      }, 200); // Quick reaction - rat starts drooling almost immediately when it hears learned tone
    };

    // Present first tone immediately for better UX
    presentTone();

    // Then present tones every 8 seconds
    const interval = setInterval(presentTone, 8000);

    // NOTE: Food (US - Unconditioned Stimulus) is delivered ONLY manually via "Deliver Food" button
    // This allows students to practice proper timing for classical conditioning

    return () => clearInterval(interval);
  }, [isRunning, isPaused, config, addEvent]);

  // Blocking experiment - automatic phase progression (tone → tone+light → light only)
  useEffect(() => {
    if (!isRunning || isPaused || config.type !== "blocking") return;

    const TRIALS_PER_PHASE = 15;

    const presentStimulus = () => {
      blockingTrialCountRef.current++;
      const trial = blockingTrialCountRef.current;

      // Determine phase from trial count
      let newPhase = 1;
      if (trial > TRIALS_PER_PHASE * 2) newPhase = 3;
      else if (trial > TRIALS_PER_PHASE) newPhase = 2;

      if (newPhase !== blockingPhaseRef.current) {
        blockingPhaseRef.current = newPhase;
        setBlockingPhase(newPhase);
        const phaseNames = ["", "Tone Only", "Tone + Light Compound", "Light Only (Test)"];
        toast({
          title: `Phase ${newPhase} — ${phaseNames[newPhase]}`,
          description: newPhase === 3
            ? "Observe: does the rat respond to the light alone?"
            : newPhase === 2
            ? "Both tone and light now presented together."
            : "",
          duration: 4000
        });
      }

      // Check extinction for tone (Phase 1 & 2)
      if (newPhase < 3 && lastToneTimestampRef.current > 0 && !toneReinforcedRef.current) {
        setLearningRates(prev => {
          const newRate = Math.max(0.05, prev.toneResponse - 0.08);
          if (prev.toneResponse > 0.1) addEvent("extinction_event", { previousRate: prev.toneResponse, newRate });
          return { ...prev, toneResponse: newRate };
        });
      }

      // Phase 1 or 2: present tone
      if (newPhase === 1 || newPhase === 2) {
        addEvent("tone");
        lastToneTimestampRef.current = Date.now();
        toneReinforcedRef.current = false;
        // Conditioned response to tone based on learning
        setTimeout(() => {
          const rate = learningRatesRef.current.toneResponse;
          if (Math.random() < rate) addEvent("conditioned_response");
        }, 200);
      }

      // Phase 2 or 3: present light
      if (newPhase === 2 || newPhase === 3) {
        addEvent("light");
        // In phase 3 only: conditioned response to light — should be very low due to blocking
        if (newPhase === 3) {
          setTimeout(() => {
            const lightRate = learningRatesRef.current.stimulusResponse;
            if (Math.random() < lightRate) addEvent("conditioned_response");
          }, 200);
        }
      }
    };

    // First stimulus immediately
    presentStimulus();
    const interval = setInterval(presentStimulus, 8000);

    return () => clearInterval(interval);
  }, [isRunning, isPaused, config.type, addEvent, toast]);

  // CER (Conditioned Emotional Response) - tone presentation with fear conditioning
  useEffect(() => {
    if (!isRunning || isPaused || config.type !== "cer") return;

    const toneDuration = config.parameters?.tone_duration || 2000;

    const presentTone = () => {
      // Check if the PREVIOUS tone was reinforced - if not, extinction occurs
      if (lastToneTimestampRef.current > 0 && !toneReinforcedRef.current) {
        setLearningRates(prev => {
          const newRate = Math.max(0.05, prev.toneResponse - 0.08);
          if (prev.toneResponse > 0.1) {
            addEvent("extinction_event", { previousRate: prev.toneResponse, newRate });
          }
          return { ...prev, toneResponse: newRate };
        });
      }

      // Record pre-tone response rate before starting the CS
      const preToneDuration = Date.now() - preToneStartTimeRef.current;
      if (preToneDuration > 0 && preToneResponsesRef.current > 0) {
        const preToneRate = (preToneResponsesRef.current / preToneDuration) * 1000 * 60; // responses per minute
        addEvent("pre_cs_rate", { rate: preToneRate, responses: preToneResponsesRef.current, duration: preToneDuration });
      }

      // Mark tone as active for suppression ratio tracking
      toneActiveRef.current = true;
      duringToneResponsesRef.current = 0;

      // Present tone (CS - Conditioned Stimulus)
      addEvent("tone");
      lastToneTimestampRef.current = Date.now();
      toneReinforcedRef.current = false;

      // Rat may show conditioned fear response based on learning
      setTimeout(() => {
        const currentRate = learningRatesRef.current.toneResponse;
        if (Math.random() < currentRate) {
          addEvent("fear_response");
        }
      }, 200);

      // End of tone - record during-CS rate and reset for next pre-CS period
      setTimeout(() => {
        toneActiveRef.current = false;
        
        // Record during-CS response rate
        const duringCsRate = (duringToneResponsesRef.current / toneDuration) * 1000 * 60; // responses per minute
        addEvent("during_cs_rate", { rate: duringCsRate, responses: duringToneResponsesRef.current, duration: toneDuration });
        
        // Calculate suppression ratio for this trial
        const preRate = preToneResponsesRef.current;
        const duringRate = duringToneResponsesRef.current;
        const suppressionRatio = (preRate + duringRate) > 0 ? duringRate / (preRate + duringRate) : 0.5;
        addEvent("suppression_ratio", { ratio: suppressionRatio, preCs: preRate, duringCs: duringRate });
        
        // Reset pre-tone tracking for next interval
        preToneResponsesRef.current = 0;
        preToneStartTimeRef.current = Date.now();
      }, toneDuration);
    };

    // Present first tone after a delay to allow baseline responding
    const initialDelay = setTimeout(presentTone, 10000);

    // Then present tones every 20 seconds (longer interval for operant baseline)
    const interval = setInterval(presentTone, 20000);

    return () => {
      clearTimeout(initialDelay);
      clearInterval(interval);
      toneActiveRef.current = false;
    };
  }, [isRunning, isPaused, config, addEvent]);

  // CER VI timer countdown
  useEffect(() => {
    if (!isRunning || isPaused || config.type !== "cer") return;

    const baseInterval = config.parameters?.interval || 60;
    
    const updateTimer = () => {
      const elapsed = (Date.now() - viIntervalStartRef.current) / 1000;
      // Variable interval: use random factor between 0.5 and 1.5 of base interval
      const currentTarget = baseInterval * (0.5 + Math.random());
      const remaining = Math.max(0, Math.ceil(currentTarget - elapsed));
      
      setViTimeRemaining(remaining);
      
      if (remaining <= 0 && !viTimerReady) {
        setViTimerReady(true);
      }
    };

    // Update every second
    updateTimer();
    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [isRunning, isPaused, config.type, config.parameters?.interval, viTimerReady]);

  // Discrimination trial scheduler
  useEffect(() => {
    if (!isRunning || isPaused || config.type !== "discrimination") return;

    const presentTrial = () => {
      // Randomly select S+ or S- (50/50 chance)
      const isPositiveStimulus = Math.random() < 0.5;
      
      if (isPositiveStimulus) {
        currentStimulusRef.current = 'S+';
        addEvent("stimulus_a");
      } else {
        currentStimulusRef.current = 'S-';
        addEvent("stimulus_b");
      }

      // Clear stimulus after 3 seconds (trial duration)
      setTimeout(() => {
        currentStimulusRef.current = null;
      }, 3000);
    };

    // Present first trial immediately
    presentTrial();

    // Then present new trials every 5 seconds (3s trial + 2s ITI)
    const interval = setInterval(presentTrial, 5000);

    return () => {
      clearInterval(interval);
      currentStimulusRef.current = null;
    };
  }, [isRunning, isPaused, config.type, addEvent]);

  // Update statistics - with paradigm-appropriate counting
  useEffect(() => {
    const isRespondent = config.type === "classical_conditioning" || config.type === "spontaneous_recovery";
    
    let totalResponses: number;
    let reinforcements: number;
    let responseRate: number;
    
    if (isRespondent) {
      // For classical conditioning: count CS presentations (tones) and US deliveries
      totalResponses = events.filter(e => e.type === "tone").length;
      // Only count "food" events to avoid double-counting (manual_reinforcement + food = 2 events per delivery)
      reinforcements = events.filter(e => e.type === "food").length;
      
      // CR rate: conditioned responses per minute
      const crEvents = events.filter(e => e.type === "conditioned_response").length;
      const elapsedMinutes = (Date.now() - sessionStartTime) / 60000;
      responseRate = elapsedMinutes > 0 ? crEvents / elapsedMinutes : 0;
    } else {
      // For operant conditioning: count lever presses and reinforcements
      totalResponses = events.filter(e =>
        e.type === "response" || e.type === "correct_response" || e.type === "incorrect_response"
      ).length;
      
      reinforcements = events.filter(e =>
        e.type === "reinforcement" || e.type === "manual_reinforcement" || e.type === "food"
      ).length;
      
      const elapsedMinutes = (Date.now() - sessionStartTime) / 60000;
      responseRate = elapsedMinutes > 0 ? totalResponses / elapsedMinutes : 0;
    }

    const correctResponses = events.filter(e => e.type === "correct_response").length;
    const incorrectResponses = events.filter(e => e.type === "incorrect_response").length;
    
    // Calculate accuracy percentage for discrimination and scent detection tasks
    const accuracy = totalResponses > 0 ? (correctResponses / totalResponses) * 100 : 0;

    // Calculate average latency
    const avgLatency = latencies.length > 0 
      ? latencies.reduce((sum, lat) => sum + lat, 0) / latencies.length 
      : 0;

    setStatistics({
      totalResponses,
      reinforcements,
      responseRate,
      correctResponses,
      incorrectResponses,
      latency: avgLatency,
      accuracy
    });
  }, [events, sessionStartTime, latencies, config.type]);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onBack ? onBack() : setLocation("/")}
                className="gap-2"
                data-testid="button-back"
              >
                <ArrowLeft className="w-4 h-4" />
                Back to Library
              </Button>
              <div>
                <h1 className="text-xl font-display font-bold">{config.name}</h1>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setInstructionsOpen(true)}
                className="gap-2"
                data-testid="button-instructions"
              >
                <HelpCircle className="w-4 h-4" />
                Instructions
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleSave}
                className="gap-2"
                disabled={!isRunning && !isPaused && events.length === 0}
                data-testid="button-export"
              >
                <Send className="w-4 h-4" />
                Export & Submit
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-3 space-y-4">
            <ExperimentControls
              isRunning={isRunning}
              isPaused={isPaused}
              config={config}
              onStart={handleStart}
              onPause={handlePause}
              onReset={handleReset}
              onSave={handleSave}
              onDeliverFood={handleDeliverFood}
              onDeliverShock={config.type === "cer" ? handleDeliverShock : undefined}
              onConfigChange={setConfig}
              canModify={canModify && !isRunning}
              viTimerReady={viTimerReady}
              viTimeRemaining={viTimeRemaining}
            />
          </div>

          <div className="lg:col-span-5 space-y-4">
            {config.type === "blocking" && isRunning && (
              <div className={`rounded-md px-4 py-3 text-sm font-medium flex items-center justify-between border ${
                blockingPhase === 1 ? "bg-blue-50 border-blue-200 text-blue-800 dark:bg-blue-950/30 dark:border-blue-800 dark:text-blue-300" :
                blockingPhase === 2 ? "bg-purple-50 border-purple-200 text-purple-800 dark:bg-purple-950/30 dark:border-purple-800 dark:text-purple-300" :
                "bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-950/30 dark:border-amber-800 dark:text-amber-300"
              }`} data-testid="blocking-phase-indicator">
                <span>
                  <span className="font-bold">Phase {blockingPhase}</span>
                  {blockingPhase === 1 && " — Tone Only (establishing tone-food association)"}
                  {blockingPhase === 2 && " — Compound: Tone + Light (light is blocked)"}
                  {blockingPhase === 3 && " — Light Only (test: observe reduced responding)"}
                </span>
                <span className="text-xs opacity-70">Trial {blockingTrialCountRef.current}</span>
              </div>
            )}
            <RatEnvironment
              isRunning={isRunning && !isPaused}
              events={events}
              experimentType={config.type}
              onLeverPress={
                config.type.startsWith("operant") || 
                config.type === "extinction" || 
                config.type === "shaping" ||
                config.type === "discrimination" ||
                config.type === "scent_detection" ||
                config.type === "cer"
                  ? handleLeverPress
                  : undefined
              }
              learningRates={learningRates}
            />
          </div>

          <div className="lg:col-span-4 space-y-4">
            <LabAssistant experimentId={config.name} statistics={statistics} events={events} />
            <DataVisualization events={events} statistics={statistics} experimentType={config.type} learningRate={learningRates.toneResponse} />
          </div>
        </div>
      </main>

      <ExportDialog
        open={exportDialogOpen}
        onOpenChange={setExportDialogOpen}
        sessionData={currentSessionData}
      />

      <Dialog open={instructionsOpen} onOpenChange={setInstructionsOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <BookOpen className="w-5 h-5" />
              Experiment Instructions
            </DialogTitle>
            <DialogDescription>
              {config.name}
            </DialogDescription>
          </DialogHeader>
          
          <ScrollArea className="max-h-[60vh] pr-4">
            <div className="space-y-6">
              <div className="space-y-3">
                <h3 className="font-semibold text-sm uppercase tracking-wide text-muted-foreground">
                  Description & Procedure
                </h3>
                <div className="text-sm leading-relaxed whitespace-pre-wrap">
                  {experimentData?.description || config.description || "No description available."}
                </div>
              </div>

              {experimentData?.learningObjectives && experimentData.learningObjectives.length > 0 && (
                <div className="space-y-3">
                  <h3 className="font-semibold text-sm uppercase tracking-wide text-muted-foreground flex items-center gap-2">
                    <Target className="w-4 h-4" />
                    Learning Objectives
                  </h3>
                  <ul className="space-y-2">
                    {experimentData.learningObjectives.map((objective, index) => (
                      <li key={index} className="flex items-start gap-2 text-sm">
                        <span className="text-primary font-medium min-w-[1.5rem]">{index + 1}.</span>
                        <span>{objective}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </ScrollArea>

          <div className="flex justify-end pt-4 border-t">
            <Button onClick={() => setInstructionsOpen(false)} data-testid="button-close-instructions">
              Got it
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
