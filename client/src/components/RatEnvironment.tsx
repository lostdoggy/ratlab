import { useEffect, useRef, useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { SessionEvent } from "@shared/schema";

interface RatEnvironmentProps {
  isRunning: boolean;
  events: SessionEvent[];
  experimentType: string;
  onLeverPress?: () => void;
  onScentFound?: (location: number) => void;
  learningRates?: {
    leverPress: number;
    toneResponse: number;
    stimulusResponse: number;
  };
}

interface RatPosition {
  x: number;
  y: number;
}

export function RatEnvironment({
  isRunning,
  events,
  experimentType,
  onLeverPress,
  onScentFound,
  learningRates = { leverPress: 0.1, toneResponse: 0.1, stimulusResponse: 0.1 }
}: RatEnvironmentProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ratPosition, setRatPosition] = useState<RatPosition>({ x: 300, y: 240 });
  const [showTone, setShowTone] = useState(false);
  const [toneStartTime, setToneStartTime] = useState<number | null>(null);
  const [msSinceTone, setMsSinceTone] = useState<number | null>(null);
  const [showFood, setShowFood] = useState(false);
  const [showStimulusA, setShowStimulusA] = useState(false);
  const [showStimulusB, setShowStimulusB] = useState(false);
  const [showReinforcement, setShowReinforcement] = useState(false);
  const [showLeverPress, setShowLeverPress] = useState(false);
  const [showConditionedResponse, setShowConditionedResponse] = useState(false);
  const [showLight, setShowLight] = useState(false);
  const [showShock, setShowShock] = useState(false);
  const [showFearResponse, setShowFearResponse] = useState(false);
  const [isFreezing, setIsFreezing] = useState(false);
  const [fearType, setFearType] = useState<"UR" | "CR">("UR");
  const [jumpOffset, setJumpOffset] = useState(0);
  const [ratBehavior, setRatBehavior] = useState<"wandering" | "approaching_lever" | "pressing_lever" | "approaching_food" | "eating" | "freezing">("wandering");
  const [isDrooling, setIsDrooling] = useState(false);
  const [droolType, setDroolType] = useState<"UR" | "CR">("UR");
  const [droolPuddles, setDroolPuddles] = useState<{ x: number; y: number; size: number; opacity: number }[]>([]);
  const [droolDropY, setDroolDropY] = useState(0);
  const animationFrameRef = useRef<number>();
  const audioContextRef = useRef<AudioContext | null>(null);
  const wanderTargetRef = useRef<{ x: number; y: number } | null>(null);
  const wanderPauseRef = useRef<number>(0);
  const behaviorTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const droolAnimationRef = useRef<number>(0);
  const isDroolingRef = useRef(false);
  
  // Keep ref in sync with state
  isDroolingRef.current = isDrooling;

  // Updated positions based on the reference image:
  // Lever is central, hopper (small black box) beside it.
  const LEVER_POS = { x: 210, y: 160 };
  const FOOD_HOPPER_POS = { x: 290, y: 190 };

  // Initialize audio context
  useEffect(() => {
    audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    return () => {
      audioContextRef.current?.close();
    };
  }, []);

  // Update timer since last tone (for classical conditioning)
  useEffect(() => {
    if (!toneStartTime) return;
    
    const updateTimer = () => {
      setMsSinceTone(Date.now() - toneStartTime);
    };
    
    // Update immediately and then every 100ms
    updateTimer();
    const interval = setInterval(updateTimer, 100);
    
    return () => clearInterval(interval);
  }, [toneStartTime]);

  // Count reinforcements for classical conditioning display
  const reinforcementCount = events.filter(e => 
    e.type === "food" || e.type === "reinforcement" || e.type === "manual_reinforcement"
  ).length;
  
  // For classical conditioning, count US deliveries (but avoid double-counting food + manual_reinforcement pairs)
  const usDeliveryCount = events.filter(e => e.type === "food").length;
  
  // For CER, count shock deliveries
  const shockDeliveryCount = events.filter(e => e.type === "shock").length;

  // Play tone sound
  const playTone = async () => {
    const audioContext = audioContextRef.current;
    if (!audioContext) return;

    if (audioContext.state === 'suspended') {
      await audioContext.resume();
    }

    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.frequency.value = 800;
    oscillator.type = 'sine';

    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.5);
  };

  // Play shriek/squeak sound for shock
  const playShriek = async () => {
    const audioContext = audioContextRef.current;
    if (!audioContext) return;

    if (audioContext.state === 'suspended') {
      await audioContext.resume();
    }

    // Create a high-pitched distressed squeak
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    // High frequency for shriek (2000-3000 Hz range)
    oscillator.frequency.value = 2500;
    oscillator.type = 'sawtooth'; // Harsh sound for distress

    // Quick attack, sustain, then fade
    gainNode.gain.setValueAtTime(0.4, audioContext.currentTime);
    gainNode.gain.setValueAtTime(0.35, audioContext.currentTime + 0.1);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.4);

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.4);

    // Add a second oscillator for more complex shriek
    const oscillator2 = audioContext.createOscillator();
    const gainNode2 = audioContext.createGain();
    oscillator2.connect(gainNode2);
    gainNode2.connect(audioContext.destination);
    oscillator2.frequency.value = 3200;
    oscillator2.type = 'square';
    gainNode2.gain.setValueAtTime(0.2, audioContext.currentTime);
    gainNode2.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
    oscillator2.start(audioContext.currentTime);
    oscillator2.stop(audioContext.currentTime + 0.3);
  };

  // Rat autonomous movement - smooth target-based movement
  useEffect(() => {
    if (!isRunning) return;

    const moveRat = () => {
      setRatPosition(prev => {
        if (ratBehavior === "wandering") {
          if (wanderPauseRef.current > 0) {
            wanderPauseRef.current--;
            return prev;
          }

          if (!wanderTargetRef.current) {
            wanderTargetRef.current = {
              x: 100 + Math.random() * 300,
              y: 220 + Math.random() * 50
            };
          }

          const target = wanderTargetRef.current;
          const dx = target.x - prev.x;
          const dy = target.y - prev.y;
          const distance = Math.sqrt(dx * dx + dy * dy);

          if (distance < 5) {
            wanderTargetRef.current = null;
            wanderPauseRef.current = 30 + Math.floor(Math.random() * 60);
            return prev;
          }

          const speed = 1.5;
          return {
            x: prev.x + (dx / distance) * speed,
            y: prev.y + (dy / distance) * speed
          };
        } else if (ratBehavior === "approaching_lever") {
          const dx = LEVER_POS.x - prev.x;
          const dy = LEVER_POS.y - prev.y;
          const distance = Math.sqrt(dx * dx + dy * dy);
          
          if (distance < 20) {
            setRatBehavior("pressing_lever");
            return prev;
          }
          
          const speed = 2.5;
          return {
            x: prev.x + (dx / distance) * speed,
            y: prev.y + (dy / distance) * speed
          };
        } else if (ratBehavior === "approaching_food") {
          const dx = FOOD_HOPPER_POS.x - prev.x;
          const dy = FOOD_HOPPER_POS.y - prev.y;
          const distance = Math.sqrt(dx * dx + dy * dy);
          
          if (distance < 20) {
            setRatBehavior("eating");
            return prev;
          }
          
          const speed = 3;
          return {
            x: prev.x + (dx / distance) * speed,
            y: prev.y + (dy / distance) * speed
          };
        } else if (ratBehavior === "eating") {
          return prev;
        } else {
          return prev;
        }
      });

      animationFrameRef.current = requestAnimationFrame(moveRat);
    };

    animationFrameRef.current = requestAnimationFrame(moveRat);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isRunning, ratBehavior]);

  // Handle lever press
  useEffect(() => {
    if (ratBehavior !== "pressing_lever" || !onLeverPress) return;

    setShowLeverPress(true);
    const pressTimeout = setTimeout(() => {
      onLeverPress();
    }, 200);

    const returnTimeout = setTimeout(() => {
      setShowLeverPress(false);
      setRatBehavior("wandering");
    }, 1000);

    return () => {
      clearTimeout(pressTimeout);
      clearTimeout(returnTimeout);
    };
  }, [ratBehavior, onLeverPress]);

  // Autonomous lever pressing
  useEffect(() => {
    if (!isRunning || !onLeverPress) return;

    const checkAutonomousPress = () => {
      setRatBehavior(currentBehavior => {
        if (currentBehavior !== "wandering") return currentBehavior;
        const pressChance = learningRates.leverPress;
        if (Math.random() < pressChance) return "approaching_lever";
        return currentBehavior;
      });
    };

    const interval = setInterval(checkAutonomousPress, 3000);
    return () => clearInterval(interval);
  }, [isRunning, onLeverPress, learningRates.leverPress]);

  // Drool animation
  useEffect(() => {
    if (!isDrooling) return;

    let animationId: number;
    const animateDrool = () => {
      droolAnimationRef.current++;
      setDroolDropY(prev => {
        // Reset when drop falls far enough
        if (prev > 40) return 0;
        return prev + 2;
      });
      // Use ref to check current value (not stale closure)
      if (isDroolingRef.current) {
        animationId = requestAnimationFrame(animateDrool);
      }
    };

    animationId = requestAnimationFrame(animateDrool);
    return () => cancelAnimationFrame(animationId);
  }, [isDrooling]);

  // Fade out puddles over time
  useEffect(() => {
    if (droolPuddles.length === 0) return;

    const fadeInterval = setInterval(() => {
      setDroolPuddles(prev => 
        prev
          .map(p => ({ ...p, opacity: p.opacity - 0.02 }))
          .filter(p => p.opacity > 0)
      );
    }, 500);

    return () => clearInterval(fadeInterval);
  }, [droolPuddles.length]);

  // Track processed event count to detect new events
  const processedEventCountRef = useRef(0);
  
  // Handle events - process any new events since last render
  useEffect(() => {
    if (events.length === 0) return;
    
    // Process only new events since last check
    const newEvents = events.slice(processedEventCountRef.current);
    processedEventCountRef.current = events.length;
    
    newEvents.forEach(event => {
      switch (event.type) {
        case "tone":
          setShowTone(true);
          setToneStartTime(Date.now());
          playTone();
          setTimeout(() => setShowTone(false), 2000);
          break;
        case "food":
        case "reinforcement":
        case "manual_reinforcement":
          setShowFood(true);
          setShowReinforcement(true);
          setIsDrooling(true);
          setDroolType("UR");
          setDroolDropY(0);
          if (behaviorTimeoutRef.current) clearTimeout(behaviorTimeoutRef.current);
          setRatBehavior("approaching_food");
          setTimeout(() => setShowFood(false), 3000);
          setTimeout(() => setShowReinforcement(false), 500);
          setTimeout(() => {
            setIsDrooling(false);
            // Leave a puddle where the rat was drooling
            setDroolPuddles(prev => [...prev.slice(-4), { 
              x: ratPosition.x, 
              y: 280, 
              size: 8 + Math.random() * 6,
              opacity: 0.7
            }]);
          }, 2500);
          behaviorTimeoutRef.current = setTimeout(() => {
            setRatBehavior("wandering");
            wanderTargetRef.current = null;
            behaviorTimeoutRef.current = null;
          }, 3000);
          break;
        case "light":
          setShowLight(true);
          setTimeout(() => setShowLight(false), 2000);
          break;
        case "stimulus_a":
          setShowStimulusA(true);
          setTimeout(() => setShowStimulusA(false), 3000);
          break;
        case "stimulus_b":
          setShowStimulusB(true);
          setTimeout(() => setShowStimulusB(false), 3000);
          break;
        case "conditioned_response":
          setShowConditionedResponse(true);
          setIsDrooling(true);
          setDroolType("CR");
          setDroolDropY(0);
          if (behaviorTimeoutRef.current) clearTimeout(behaviorTimeoutRef.current);
          setRatBehavior("approaching_food");
          setTimeout(() => {
            setIsDrooling(false);
            // Leave a puddle where the rat was drooling
            setDroolPuddles(prev => [...prev.slice(-4), { 
              x: ratPosition.x, 
              y: 280, 
              size: 6 + Math.random() * 4,
              opacity: 0.6
            }]);
          }, 2000);
          behaviorTimeoutRef.current = setTimeout(() => {
            setShowConditionedResponse(false);
            setRatBehavior("wandering");
            wanderTargetRef.current = null;
            behaviorTimeoutRef.current = null;
          }, 2000);
          break;
        case "shock":
          setShowShock(true);
          setIsFreezing(true);
          setFearType("UR");
          if (behaviorTimeoutRef.current) clearTimeout(behaviorTimeoutRef.current);
          setRatBehavior("freezing");
          // Play shriek sound
          playShriek();
          // Jump animation - quick up then down
          setJumpOffset(-30);
          setTimeout(() => setJumpOffset(-15), 100);
          setTimeout(() => setJumpOffset(-25), 200);
          setTimeout(() => setJumpOffset(-10), 300);
          setTimeout(() => setJumpOffset(0), 400);
          // Shock lasts 3 seconds
          setTimeout(() => {
            setShowShock(false);
            setIsFreezing(false);
            setRatBehavior("wandering");
            wanderTargetRef.current = null;
            behaviorTimeoutRef.current = null;
          }, 3000);
          break;
        case "fear_response":
          setShowFearResponse(true);
          setIsFreezing(true);
          setFearType("CR");
          if (behaviorTimeoutRef.current) clearTimeout(behaviorTimeoutRef.current);
          setRatBehavior("freezing");
          // Conditioned fear response lasts 2.5 seconds
          behaviorTimeoutRef.current = setTimeout(() => {
            setShowFearResponse(false);
            setIsFreezing(false);
            setRatBehavior("wandering");
            wanderTargetRef.current = null;
            behaviorTimeoutRef.current = null;
          }, 2500);
          break;
      }
    });
  }, [events]);

  // Draw environment
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const floorY = canvas.height * 0.7;

    // --- CHAMBER WALLS (Brushed metal look) ---
    const wallGradient = ctx.createLinearGradient(0, 0, canvas.width, 0);
    wallGradient.addColorStop(0, "#b8b8b8");
    wallGradient.addColorStop(0.3, "#d8d8d8");
    wallGradient.addColorStop(0.5, "#e8e8e8");
    wallGradient.addColorStop(0.7, "#d8d8d8");
    wallGradient.addColorStop(1, "#b8b8b8");
    ctx.fillStyle = wallGradient;
    ctx.fillRect(0, 0, canvas.width, floorY);

    // Subtle brushed metal texture lines
    ctx.strokeStyle = "rgba(150, 150, 150, 0.1)";
    ctx.lineWidth = 1;
    for (let y = 0; y < floorY; y += 3) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }

    // Left corner shadow
    const leftShadow = ctx.createLinearGradient(0, 0, 60, 0);
    leftShadow.addColorStop(0, "rgba(80, 80, 80, 0.3)");
    leftShadow.addColorStop(1, "rgba(80, 80, 80, 0)");
    ctx.fillStyle = leftShadow;
    ctx.fillRect(0, 0, 60, floorY);

    // Right corner shadow
    const rightShadow = ctx.createLinearGradient(canvas.width - 60, 0, canvas.width, 0);
    rightShadow.addColorStop(0, "rgba(80, 80, 80, 0)");
    rightShadow.addColorStop(1, "rgba(80, 80, 80, 0.3)");
    ctx.fillStyle = rightShadow;
    ctx.fillRect(canvas.width - 60, 0, 60, floorY);

    // --- GRID FLOOR (Metal grating) ---
    const floorGradient = ctx.createLinearGradient(0, floorY, 0, canvas.height);
    floorGradient.addColorStop(0, "#404040");
    floorGradient.addColorStop(1, "#303030");
    ctx.fillStyle = floorGradient;
    ctx.fillRect(0, floorY, canvas.width, canvas.height - floorY);

    // Grid pattern
    ctx.strokeStyle = "#505050";
    ctx.lineWidth = 2;
    const gridSpacing = 18;
    for (let x = 0; x < canvas.width; x += gridSpacing) {
      ctx.beginPath();
      ctx.moveTo(x, floorY);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }
    for (let y = floorY; y < canvas.height; y += gridSpacing) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(canvas.width, y);
      ctx.stroke();
    }

    // --- LEVER (Left side wall) ---
    const leverX = LEVER_POS.x;
    const leverY = LEVER_POS.y;
    // Mounting plate
    ctx.fillStyle = "#2a2a2a";
    ctx.fillRect(leverX - 25, leverY - 25, 50, 50);
    ctx.strokeStyle = "#444";
    ctx.lineWidth = 2;
    ctx.strokeRect(leverX - 25, leverY - 25, 50, 50);
    // Lever bar
    ctx.fillStyle = showLeverPress ? "#888888" : "#c0c0c0";
    ctx.beginPath();
    ctx.roundRect(leverX - 30, leverY - 4, 60, 8, 4);
    ctx.fill();
    ctx.strokeStyle = "#666";
    ctx.stroke();
    // Lever pivot
    ctx.fillStyle = "#555";
    ctx.beginPath();
    ctx.arc(leverX, leverY, 6, 0, Math.PI * 2);
    ctx.fill();

    // --- FOOD HOPPER (Right side wall) ---
    const hopperX = FOOD_HOPPER_POS.x;
    const hopperY = FOOD_HOPPER_POS.y;
    // Hopper housing
    ctx.fillStyle = "#333";
    ctx.fillRect(hopperX - 20, hopperY - 25, 40, 50);
    ctx.strokeStyle = "#555";
    ctx.lineWidth = 2;
    ctx.strokeRect(hopperX - 20, hopperY - 25, 40, 50);
    // Hopper opening (food tray)
    ctx.fillStyle = "#1a1a1a";
    ctx.fillRect(hopperX - 15, hopperY - 5, 30, 25);
    // Lip
    ctx.fillStyle = "#666";
    ctx.fillRect(hopperX - 18, hopperY + 20, 36, 4);

    // Food pellets when delivered - multiple visible pellets
    if (showFood) {
      // Draw multiple food pellets for visibility
      const pellets = [
        { x: hopperX - 6, y: hopperY + 6 },
        { x: hopperX + 5, y: hopperY + 8 },
        { x: hopperX, y: hopperY + 12 },
      ];
      pellets.forEach((pellet, i) => {
        // Pellet body - brown/tan color
        ctx.fillStyle = "#c4a35a";
        ctx.beginPath();
        ctx.ellipse(pellet.x, pellet.y, 7, 5, 0.2 * i, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#8B6914";
        ctx.lineWidth = 1;
        ctx.stroke();
        // Highlight
        ctx.fillStyle = "rgba(255, 255, 220, 0.5)";
        ctx.beginPath();
        ctx.ellipse(pellet.x - 2, pellet.y - 2, 2.5, 1.5, 0, 0, Math.PI * 2);
        ctx.fill();
      });
      
      // "Food!" label for clarity
      ctx.fillStyle = "#22c55e";
      ctx.font = "bold 12px sans-serif";
      ctx.fillText("Food!", hopperX - 16, hopperY - 30);
    }

    // --- LIGHT FIXTURE (Top left, opposite speaker) ---
    const ltX = 60;
    const ltY = 45;
    // Fixture housing (dark metal box)
    ctx.fillStyle = "#333";
    ctx.beginPath();
    ctx.roundRect(ltX - 18, ltY - 18, 36, 30, 4);
    ctx.fill();
    ctx.strokeStyle = "#222";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    if (showLight) {
      // Glowing halo behind bulb
      const glow = ctx.createRadialGradient(ltX, ltY + 2, 0, ltX, ltY + 2, 55);
      glow.addColorStop(0, "rgba(255, 240, 100, 0.55)");
      glow.addColorStop(0.5, "rgba(255, 220, 50, 0.18)");
      glow.addColorStop(1, "rgba(255, 200, 0, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(ltX, ltY + 2, 55, 0, Math.PI * 2);
      ctx.fill();
      // Bright bulb
      ctx.fillStyle = "#fffbe0";
      ctx.beginPath();
      ctx.arc(ltX, ltY + 4, 11, 0, Math.PI * 2);
      ctx.fill();
      // Inner bright spot
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(ltX - 2, ltY + 2, 5, 0, Math.PI * 2);
      ctx.fill();
      // Light rays
      ctx.strokeStyle = "rgba(255, 240, 120, 0.6)";
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(ltX + Math.cos(angle) * 13, ltY + 4 + Math.sin(angle) * 13);
        ctx.lineTo(ltX + Math.cos(angle) * 22, ltY + 4 + Math.sin(angle) * 22);
        ctx.stroke();
      }
      // "Light!" label
      ctx.fillStyle = "#ca8a04";
      ctx.font = "bold 12px sans-serif";
      ctx.fillText("Light!", ltX - 17, ltY + 30);
    } else {
      // Off bulb (dark yellow-grey)
      ctx.fillStyle = "#888860";
      ctx.beginPath();
      ctx.arc(ltX, ltY + 4, 11, 0, Math.PI * 2);
      ctx.fill();
    }

    // --- SPEAKER (Top right) ---
    const spX = canvas.width - 60;
    const spY = 45;
    ctx.fillStyle = "#222";
    ctx.beginPath();
    ctx.arc(spX, spY, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#444";
    ctx.lineWidth = 3;
    ctx.stroke();
    // Speaker cone
    ctx.fillStyle = "#333";
    ctx.beginPath();
    ctx.arc(spX, spY, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#444";
    ctx.beginPath();
    ctx.arc(spX, spY, 8, 0, Math.PI * 2);
    ctx.fill();
    
    // Tone sound waves
    if (showTone) {
      ctx.strokeStyle = "rgba(100, 180, 255, 0.7)";
      ctx.lineWidth = 3;
      for (let i = 1; i <= 4; i++) {
        ctx.beginPath();
        ctx.arc(spX, spY, 22 + i * 12, -0.6, 0.6);
        ctx.stroke();
      }
    }

    // --- STIMULUS OVERLAYS (Yellow/Blue for discrimination) ---
    if (showStimulusA) {
      ctx.fillStyle = "rgba(255, 220, 50, 0.25)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#b8860b";
      ctx.font = "bold 18px sans-serif";
      ctx.fillText("S+ (Yellow)", 15, 30);
    }
    if (showStimulusB) {
      ctx.fillStyle = "rgba(50, 100, 255, 0.25)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "#1e3a8a";
      ctx.font = "bold 18px sans-serif";
      ctx.fillText("S- (Blue)", 15, 30);
    }

    // --- SHOCK EFFECT (red flash) ---
    if (showShock) {
      ctx.fillStyle = "rgba(255, 50, 50, 0.15)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      // Draw electric bolt symbols
      ctx.strokeStyle = "#ff4444";
      ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        const boltX = 100 + i * 150;
        const boltY = 50;
        ctx.beginPath();
        ctx.moveTo(boltX, boltY);
        ctx.lineTo(boltX - 8, boltY + 20);
        ctx.lineTo(boltX + 5, boltY + 20);
        ctx.lineTo(boltX - 5, boltY + 40);
        ctx.stroke();
      }
    }

    // --- RAT (White lab rat) ---
    // Add shaking effect when freezing with fear, and jump offset when shocked
    const shakeOffset = isFreezing ? (Math.random() - 0.5) * 6 : 0;
    const ratX = ratPosition.x + shakeOffset;
    const baseRatY = Math.max(floorY + 20, Math.min(canvas.height - 20, ratPosition.y));
    const ratY = baseRatY + jumpOffset + (isFreezing ? (Math.random() - 0.5) * 4 : 0);
    
    let facingDir: number;
    if (ratBehavior === "approaching_food" || ratBehavior === "eating") {
      facingDir = ratX < FOOD_HOPPER_POS.x ? 1 : -1;
    } else if (ratBehavior === "approaching_lever" || ratBehavior === "pressing_lever") {
      facingDir = ratX < LEVER_POS.x ? 1 : -1;
    } else {
      facingDir = wanderTargetRef.current 
        ? (wanderTargetRef.current.x > ratX ? 1 : -1) 
        : (ratX < canvas.width / 2 ? -1 : 1);
    }
    const dir = facingDir;

    // Shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.25)";
    ctx.beginPath();
    ctx.ellipse(ratX, ratY + 12, 22, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Body (white/cream colored)
    ctx.fillStyle = "#f5f0e8";
    ctx.beginPath();
    ctx.ellipse(ratX, ratY, 22, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#e0dcd0";
    ctx.lineWidth = 1;
    ctx.stroke();

    // Head
    ctx.fillStyle = "#f5f0e8";
    ctx.beginPath();
    ctx.ellipse(ratX + dir * 18, ratY - 4, 13, 10, dir * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Ear
    ctx.fillStyle = "#f0e0d8";
    ctx.beginPath();
    ctx.ellipse(ratX + dir * 12, ratY - 14, 7, 5, dir * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#e8c8c0";
    ctx.beginPath();
    ctx.ellipse(ratX + dir * 12, ratY - 14, 4, 3, dir * 0.5, 0, Math.PI * 2);
    ctx.fill();

    // Eye (pink/red for albino)
    ctx.fillStyle = "#cc6666";
    ctx.beginPath();
    ctx.arc(ratX + dir * 24, ratY - 6, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(ratX + dir * 23, ratY - 7, 1, 0, Math.PI * 2);
    ctx.fill();

    // Nose
    ctx.fillStyle = "#e8a0a0";
    ctx.beginPath();
    ctx.ellipse(ratX + dir * 30, ratY - 2, 3, 2.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Whiskers
    ctx.strokeStyle = "#ccc";
    ctx.lineWidth = 0.5;
    for (let w = -1; w <= 1; w++) {
      ctx.beginPath();
      ctx.moveTo(ratX + dir * 28, ratY - 1 + w * 3);
      ctx.lineTo(ratX + dir * 42, ratY - 3 + w * 5);
      ctx.stroke();
    }

    // Tail
    ctx.strokeStyle = "#e8c0c0";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(ratX - dir * 22, ratY + 2);
    ctx.quadraticCurveTo(ratX - dir * 38, ratY + 12, ratX - dir * 55, ratY + 2);
    ctx.stroke();

    // --- LIGHTNING BOLTS emanating from rat when shocked ---
    if (showShock) {
      ctx.strokeStyle = "#ffcc00";
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      
      // Draw multiple lightning bolts around the rat
      const boltAngles = [
        { angle: -Math.PI / 4, len: 35 },      // Upper right
        { angle: -3 * Math.PI / 4, len: 30 },  // Upper left
        { angle: Math.PI / 6, len: 25 },       // Lower right
        { angle: 5 * Math.PI / 6, len: 28 },   // Lower left
        { angle: -Math.PI / 2, len: 40 },      // Straight up
      ];
      
      boltAngles.forEach(({ angle, len }) => {
        const startX = ratX + Math.cos(angle) * 20;
        const startY = ratY + Math.sin(angle) * 12;
        const midX = startX + Math.cos(angle) * len * 0.4;
        const midY = startY + Math.sin(angle) * len * 0.4;
        const endX = startX + Math.cos(angle) * len;
        const endY = startY + Math.sin(angle) * len;
        
        // Jagged lightning bolt
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(midX + 5, midY - 3);
        ctx.lineTo(midX - 3, midY + 2);
        ctx.lineTo(endX, endY);
        ctx.stroke();
      });
      
      // Yellow glow around rat
      ctx.strokeStyle = "rgba(255, 200, 50, 0.6)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(ratX, ratY, 30, 20, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // --- DROOL PUDDLES on floor ---
    droolPuddles.forEach(puddle => {
      // Watery blue puddle
      ctx.fillStyle = `rgba(135, 206, 250, ${puddle.opacity})`;
      ctx.beginPath();
      ctx.ellipse(puddle.x, puddle.y, puddle.size * 1.5, puddle.size * 0.6, 0, 0, Math.PI * 2);
      ctx.fill();
      // Shine on puddle
      ctx.fillStyle = `rgba(255, 255, 255, ${puddle.opacity * 0.5})`;
      ctx.beginPath();
      ctx.ellipse(puddle.x - puddle.size * 0.3, puddle.y - puddle.size * 0.1, puddle.size * 0.4, puddle.size * 0.2, -0.3, 0, Math.PI * 2);
      ctx.fill();
    });

    // --- DROOLING ANIMATION ---
    if (isDrooling) {
      const mouthX = ratX + dir * 33;
      const mouthY = ratY;
      
      // Drool string hanging from mouth
      ctx.strokeStyle = "rgba(135, 206, 250, 0.8)";
      ctx.lineWidth = 3;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(mouthX, mouthY);
      ctx.quadraticCurveTo(
        mouthX + Math.sin(droolDropY * 0.2) * 3, 
        mouthY + droolDropY * 0.5, 
        mouthX, 
        mouthY + droolDropY
      );
      ctx.stroke();
      
      // Drool drop at end
      ctx.fillStyle = "rgba(135, 206, 250, 0.9)";
      ctx.beginPath();
      ctx.ellipse(mouthX, mouthY + droolDropY, 4, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      
      // Shine on drool drop
      ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
      ctx.beginPath();
      ctx.arc(mouthX - 1, mouthY + droolDropY - 2, 1.5, 0, Math.PI * 2);
      ctx.fill();
      
      // Second drool string (offset timing)
      const drool2Y = (droolDropY + 20) % 40;
      ctx.strokeStyle = "rgba(135, 206, 250, 0.6)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(mouthX - 3, mouthY + 2);
      ctx.quadraticCurveTo(
        mouthX - 3 + Math.sin(drool2Y * 0.3) * 2, 
        mouthY + 2 + drool2Y * 0.5, 
        mouthX - 3, 
        mouthY + 2 + drool2Y
      );
      ctx.stroke();
      
      // Second drop
      ctx.fillStyle = "rgba(135, 206, 250, 0.8)";
      ctx.beginPath();
      ctx.ellipse(mouthX - 3, mouthY + 2 + drool2Y, 3, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }

  }, [ratPosition, ratBehavior, showTone, showLight, showFood, showStimulusA, showStimulusB, showReinforcement, showLeverPress, showConditionedResponse, isDrooling, droolDropY, droolPuddles, isFreezing, showShock, jumpOffset]);

  return (
    <Card className="p-4">
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">Operant Chamber</h3>
          <div className="flex gap-2">
            {showTone && <Badge variant="secondary">Tone Active</Badge>}
            {showLight && <Badge className="bg-yellow-400 text-yellow-900">Light Active</Badge>}
            {showLeverPress && <Badge variant="default">Lever Pressed!</Badge>}
            {showConditionedResponse && <Badge variant="default">Conditioned Response!</Badge>}
            {isDrooling && (
              <Badge className="bg-blue-400">
                {droolType === "UR" ? "Salivating (UR - Food)!" : "Salivating (CR - Tone)!"}
              </Badge>
            )}
            {isFreezing && (
              <Badge className="bg-red-500">
                {fearType === "UR" ? "Freezing (UR - Shock)!" : "Freezing (CR - Tone)!"}
              </Badge>
            )}
            {showShock && <Badge className="bg-red-600">Shock Delivered!</Badge>}
            {showReinforcement && (
              experimentType === "classical_conditioning" || experimentType === "spontaneous_recovery" || experimentType === "blocking"
                ? <Badge className="bg-green-600">US Delivered!</Badge>
                : <Badge className="bg-green-600">Reinforced!</Badge>
            )}
          </div>
        </div>
        
        {(experimentType === "classical_conditioning" || experimentType === "spontaneous_recovery" || experimentType === "blocking") && (
          <div className="flex items-center justify-between text-sm bg-muted/50 rounded px-3 py-2">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground">Time since tone:</span>
                <span className="font-mono font-semibold" data-testid="text-ms-since-tone">
                  {msSinceTone !== null ? `${msSinceTone.toLocaleString()}ms` : "—"}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground">US Deliveries:</span>
              <span className="font-mono font-semibold" data-testid="text-us-count">
                {usDeliveryCount}
              </span>
            </div>
          </div>
        )}
        
        {experimentType === "cer" && (
          <div className="flex items-center justify-between text-sm bg-red-50 dark:bg-red-950/30 rounded px-3 py-2">
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-muted-foreground">Time since tone:</span>
                <span className="font-mono font-semibold" data-testid="text-ms-since-tone">
                  {msSinceTone !== null ? `${msSinceTone.toLocaleString()}ms` : "—"}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground">Shock Deliveries:</span>
              <span className="font-mono font-semibold text-red-600" data-testid="text-shock-count">
                {shockDeliveryCount}
              </span>
            </div>
          </div>
        )}
        
        <div className="relative bg-[#f0f0f0] border-2 border-border rounded-md overflow-hidden">
          <canvas
            ref={canvasRef}
            width={500}
            height={320}
            className="w-full"
            data-testid="canvas-environment"
          />
        </div>
      </div>
    </Card>
  );
}
