import type { PreConfiguredExperiment } from "@shared/schema";

export const preConfiguredExperiments: PreConfiguredExperiment[] = [
  // Classical Conditioning Experiments (4 total)
  {
    id: "classical-1-acquisition-extinction",
    type: "classical_conditioning",
    name: "Classical Conditioning 1: Acquisition and Extinction",
    description: "Establish a classically conditioned response by pairing a tone (CS) with food (US), then observe extinction as the tone is presented without food reinforcement.\n\n**WHAT TO REINFORCE (Acquisition Phase):** Click \"Deliver Food\" within 1-2 seconds AFTER the tone ends (or during the last second of the tone). Do this consistently for ~20 tone presentations. The rat should begin approaching the food hopper when it hears the tone.\n\n**WHAT TO REINFORCE (Extinction Phase):** After the rat is responding well to the tone, STOP delivering food when the tone plays. Simply observe the conditioned response decline over time.",
    learningObjectives: [
      "Define unconditioned stimulus (US), unconditioned response (UR), conditioned stimulus (CS), and conditioned response (CR)",
      "Observe acquisition phase: development of CR through CS-US pairing",
      "Observe extinction phase: decline of CR when CS is presented without US",
      "Understand spontaneous recovery: temporary return of CR after extinction period"
    ],
    config: {
      type: "classical_conditioning",
      name: "Classical Conditioning 1: Acquisition and Extinction",
      parameters: {
        tone_duration: 2000,
        food_pairing: true,
      }
    }
  },
  {
    id: "classical-2-cs-us-temporal",
    type: "classical_conditioning",
    name: "Classical Conditioning 2: CS-US Temporal Arrangements & Intensities",
    description: "Investigate how the timing between tone (CS) and food (US) affects the strength of conditioning.\n\n**WHAT TO REINFORCE:** Vary the timing of when you deliver food relative to the tone:\n- FORWARD PAIRING (best): Deliver food within 1 second AFTER the tone ends. This creates the strongest association.\n- SIMULTANEOUS: Deliver food while the tone is still playing. This produces moderate conditioning.\n- TRACE PAIRING: Wait 2-3 seconds after the tone ends before delivering food. This results in weaker conditioning.\n- BACKWARD PAIRING: Deliver food BEFORE the tone even plays. This typically results in little to no conditioning.\n\n**WHAT TO OBSERVE:** Note how quickly the rat begins approaching the hopper during the tone for each timing pattern. Optimal timing (Forward) will produce the fastest and most reliable learning.\n\n**EXPERIMENTAL PROCEDURE:** Run approximately 30 trials with one timing pattern and observe the rat's behavior. Then switch to a different timing and run another 30 trials to compare the results.",
    learningObjectives: [
      "Understand how temporal relationships between CS and US affect conditioning strength",
      "Compare different CS-US intervals (simultaneous, forward trace, backward)",
      "Explore how stimulus intensity affects conditioned response magnitude",
      "Identify optimal CS-US timing for strongest acquisition"
    ],
    config: {
      type: "classical_conditioning",
      name: "Classical Conditioning 2: CS-US Temporal Arrangements & Intensities",
      parameters: {
        tone_duration: 2000,
        food_pairing: true,
      }
    }
  },
  {
    id: "classical-3-cer",
    type: "cer",
    name: "Classical Conditioning 3: Conditioned Emotional Response (CER)",
    description: "Demonstrate fear conditioning by pairing a tone (CS) with an electric shock (US) while the rat lever presses for food on a VI 1' schedule.\n\n**PROCEDURE:**\n1. **Baseline Phase:** The rat presses the lever for food on a Variable Interval 1 minute schedule. When the VI timer turns GREEN, the next lever press will be reinforced - click \"Deliver Food\" to maintain baseline responding.\n2. **CS-US Pairing:** When the tone (CS) plays, click \"Deliver Shock\" within 1-2 seconds after the tone ends.\n3. **Measure Suppression:** Watch how lever pressing changes during the tone. Fear will suppress ongoing operant behavior.\n\n**SUPPRESSION RATIO:** Response rate during CS / (Response rate during CS + Response rate pre-CS)\n- Ratio = 0.5 means no suppression (equal responding)\n- Ratio approaching 0 means complete suppression (fear stops lever pressing)\n\n**WHAT TO OBSERVE:** Initially the rat presses steadily for food. After CS-US pairings, the tone will cause the rat to freeze and stop pressing (suppression). The report will calculate suppression ratios for you.",
    learningObjectives: [
      "Understand conditioned emotional response (CER) procedure",
      "Observe fear/anxiety response development through CS-US pairing",
      "Measure suppression of ongoing behavior when fear-conditioned stimulus is presented",
      "Calculate and interpret suppression ratios",
      "Distinguish between unconditioned fear response (to shock) and conditioned fear response (to tone)"
    ],
    config: {
      type: "cer",
      name: "Classical Conditioning 3: Conditioned Emotional Response (CER)",
      parameters: {
        tone_duration: 2000,
        shock_duration: 3000,
        schedule: "variable_interval",
        interval: 60,
      }
    }
  },
  {
    id: "classical-4-blocking",
    type: "blocking",
    name: "Classical Conditioning 4: Blocking Effect",
    description: "Demonstrate the blocking effect where pre-training with one CS prevents conditioning of a second CS.\n\n**PHASE 1 - TONE ONLY (Trials 1–15):**\nThe tone sounds every 8 seconds. Click \"Deliver Food\" 1–2 seconds after the tone ends each time. After ~15 reinforced trials the rat will reliably approach the hopper when the tone plays.\n\n**PHASE 2 - COMPOUND STIMULUS (Trials 16–30):**\nThe tone AND a light now come on together. Continue clicking \"Deliver Food\" after each compound presentation. The rat keeps responding — but because the tone already fully predicts food, the light gains little associative strength.\n\n**PHASE 3 - LIGHT ONLY (Trials 31+):**\nOnly the light appears — no tone. Watch whether the rat approaches the hopper. Because of blocking, the rat should show little or no conditioned response to the light alone, demonstrating that prior learning with the tone prevented the light from being associated with food.\n\nThis demonstrates the Blocking Effect (Kamin, 1969) and supports the Rescorla-Wagner model.",
    learningObjectives: [
      "Understand blocking effect: prior learning can prevent new associations",
      "Observe Phase 1: acquisition of tone-food association",
      "Observe Phase 2: compound stimulus (tone + light) with reduced conditioning to light",
      "Observe Phase 3: light alone produces little/no conditioned response",
      "Apply Rescorla-Wagner theory to explain experimental results"
    ],
    config: {
      type: "blocking",
      name: "Classical Conditioning 4: Blocking Effect",
      parameters: {
        tone_duration: 2000,
        food_pairing: true,
      }
    }
  },

  // Operant Conditioning Experiments (4 total)
  {
    id: "operant-1-conditioned-reinforcement",
    type: "operant_fr",
    name: "Operant Conditioning 1: Conditioned Reinforcement",
    description: "Train the rat to press a lever for a tone that was previously paired with food.\n\n**PREPARATION (if needed):** If the rat doesn't know how to press the lever, spend the first 5 minutes reinforcing lever presses with food by clicking \"Deliver Food\" every time the rat presses the lever.\n\n**MAIN EXPERIMENT:** \nNow switch modes: Set the program to deliver a TONE (not food) when the lever is pressed. Click \"Deliver Food\" button sparingly (~every 5-10 lever presses). The goal is to see if the tone alone (which was previously paired with food) is reinforcing enough to maintain lever pressing, even though food is rarely delivered. If the tone is a true conditioned reinforcer, response rates should stay high.",
    learningObjectives: [
      "Understand conditioned reinforcement principles",
      "Observe establishment of secondary reinforcement (tone paired with food)",
      "Measure response rates using conditioned reinforcer",
      "Compare responding with primary vs. secondary reinforcement"
    ],
    config: {
      type: "operant_fr",
      name: "Operant Conditioning 1: Conditioned Reinforcement",
      parameters: {
        schedule: "fixed_ratio",
        ratio: 5,
      }
    }
  },
  {
    id: "operant-2-shaping",
    type: "shaping",
    name: "Operant Conditioning 2: Shaping",
    description: "Use successive approximations to train complex lever pressing behavior.\n\n**STAGE 1 - APPROACH (First 10 minutes):** Click \"Deliver Food\" ONLY when the rat comes within a foot of the lever. Ignore all other behaviors. Once the rat is consistently approaching the lever area ~5+ times per minute, move to Stage 2.\n\n**STAGE 2 - TOUCH (Next 10 minutes):** Click \"Deliver Food\" ONLY when the rat's nose or paw touches the lever. Don't reinforce just being near it anymore. Wait for actual contact. Continue until ~10+ touches per minute.\n\n**STAGE 3 - PRESS (Final 10+ minutes):** Click \"Deliver Food\" ONLY when the rat actually presses down on the lever (you'll see the lever move). This is the final target behavior. The rat should increase pressing rate as it learns what produces reinforcement.",
    learningObjectives: [
      "Understand shaping and successive approximation procedures",
      "Recognize behavior chains: approach → touch → press",
      "Practice differential reinforcement of successive approximations",
      "Observe how complex behaviors emerge from building blocks"
    ],
    config: {
      type: "shaping",
      name: "Operant Conditioning 2: Shaping",
      parameters: {
        target_behavior: "lever_press_sequence",
      }
    }
  },
  {
    id: "operant-3-stimulus-control",
    type: "discrimination",
    name: "Operant Conditioning 3: Stimulus Control",
    description: "Train the rat to discriminate between stimuli by only reinforcing lever presses during the correct stimulus.\n\n**REINFORCEMENT RULE:**\n- When you see the YELLOW stimulus (S+): Click \"Deliver Food\" every time the rat presses the lever\n- When you see the BLUE stimulus (S-): DO NOT click \"Deliver Food\" no matter how many times the rat presses\n\nThe yellow and blue stimuli will alternate. Be consistent: always reward during yellow, never reward during blue. After ~100-150 lever presses (mix of both stimulus conditions), the rat should learn to press mostly during yellow and inhibit pressing during blue.",
    learningObjectives: [
      "Understand stimulus discrimination and discriminative control",
      "Train differential responding: respond to S+, withhold response to S-",
      "Measure discrimination accuracy and learning curves",
      "Apply stimulus control in behavior modification"
    ],
    config: {
      type: "discrimination",
      name: "Operant Conditioning 3: Stimulus Control",
      parameters: {
        stimulus_a: "light",
        stimulus_b: "dark",
      }
    }
  },
  {
    id: "operant-4-backwards-chaining",
    type: "extinction",
    name: "Operant Conditioning 4: Backwards Chaining",
    description: "Establish a chain of behaviors by teaching the final behavior first, then working backwards.\n\n**STEP 1 - FINAL BEHAVIOR (First 10 minutes):** Click \"Deliver Food\" ONLY when the rat approaches the food hopper. Ignore everything else. Get the rat reliably approaching the hopper.\n\n**STEP 2 - PENULTIMATE BEHAVIOR (Next 10 minutes):** Now click \"Deliver Food\" when the rat presses the lever. This lever press should now function as a conditioned reinforcer because it predicts access to the hopper behavior. The rat should start increasing lever presses.\n\n**STEP 3 - EARLIER BEHAVIOR (Final 10 minutes):** If time permits, add an earlier step: reinforce the rat approaching the lever, since approaching the lever leads to pressing, which leads to approaching the hopper.\n\nThe chain builds backwards: approach hopper ← press lever ← approach lever",
    learningObjectives: [
      "Understand chaining and backwards chaining procedures",
      "Recognize how final behavior serves as conditioned reinforcer for previous behavior",
      "Observe behavior sequences established through successive reinforcement",
      "Apply chaining to build complex, multi-step behaviors"
    ],
    config: {
      type: "extinction",
      name: "Operant Conditioning 4: Backwards Chaining",
      parameters: {
        schedule: "continuous",
      }
    }
  },

  // Additional Standard Experiments (for reference/extended curriculum)
  {
    id: "operant-fr-standard",
    type: "operant_fr",
    name: "Fixed Ratio Schedule (FR-5)",
    description: "Operant schedule where every 5th lever press is reinforced.\n\n**WHAT TO REINFORCE:** Click \"Deliver Food\" after every 5th lever press. Count the presses and deliver food consistently on the 5th press. This should produce a high, steady response rate with brief pauses after each reinforcement.",
    learningObjectives: [
      "Understand fixed ratio reinforcement schedules",
      "Observe high, steady response rates",
      "Identify post-reinforcement pauses",
      "Calculate response-to-reinforcement ratios"
    ],
    config: {
      type: "operant_fr",
      name: "Fixed Ratio Schedule (FR-5)",
      parameters: {
        schedule: "fixed_ratio",
        ratio: 5,
      }
    }
  },
  {
    id: "operant-vr-standard",
    type: "operant_vr",
    name: "Variable Ratio Schedule (VR-10)",
    description: "Reinforcement delivered after an average of 10 responses (varies each time).\n\n**WHAT TO REINFORCE:** Click \"Deliver Food\" unpredictably after lever presses, but aim for an average of every 10 presses (sometimes 7, sometimes 12, sometimes 9, etc.). This schedule produces high, consistent response rates with minimal pausing.",
    learningObjectives: [
      "Understand variable ratio schedules",
      "Compare VR to FR response patterns",
      "Observe resistance to extinction with VR",
      "Analyze cumulative response records"
    ],
    config: {
      type: "operant_vr",
      name: "Variable Ratio Schedule (VR-10)",
      parameters: {
        schedule: "variable_ratio",
        ratio: 10,
      }
    }
  },
  {
    id: "operant-fi-standard",
    type: "operant_fi",
    name: "Fixed Interval Schedule (FI-30s)",
    description: "First lever press after 30 seconds is reinforced.\n\n**WHAT TO REINFORCE:** Click \"Deliver Food\" for the first lever press that occurs 30+ seconds after the previous reinforcement. If the rat presses during the first 30 seconds, don't reinforce. This produces a scalloped response pattern where pressing increases as time passes.",
    learningObjectives: [
      "Understand fixed interval schedules",
      "Identify scalloped response patterns",
      "Observe temporal discrimination",
      "Compare time-based vs. response-based schedules"
    ],
    config: {
      type: "operant_fi",
      name: "Fixed Interval Schedule (FI-30s)",
      parameters: {
        schedule: "fixed_interval",
        interval: 30000,
      }
    }
  },
  {
    id: "operant-vi-standard",
    type: "operant_vi",
    name: "Variable Interval Schedule (VI-20s)",
    description: "Reinforcement available after variable time intervals (average 20 seconds).\n\n**WHAT TO REINFORCE:** Click \"Deliver Food\" for lever presses that occur after variable time periods averaging 20 seconds (sometimes 10s, sometimes 30s, sometimes 15s). This produces steady, moderate response rates.",
    learningObjectives: [
      "Understand variable interval schedules",
      "Observe steady response rates",
      "Compare VI to FI patterns",
      "Analyze interval-based reinforcement"
    ],
    config: {
      type: "operant_vi",
      name: "Variable Interval Schedule (VI-20s)",
      parameters: {
        schedule: "variable_interval",
        interval: 20000,
      }
    }
  },
];

export function getExperimentById(id: string): PreConfiguredExperiment | undefined {
  return preConfiguredExperiments.find(exp => exp.id === id);
}

export function getExperimentsByType(type: string): PreConfiguredExperiment[] {
  return preConfiguredExperiments.filter(exp => exp.type === type);
}
