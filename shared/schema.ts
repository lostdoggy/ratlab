import { z } from "zod";

// Experiment Types
export const experimentTypes = [
  "classical_conditioning",
  "blocking",
  "cer",
  "operant_fr",
  "operant_vr", 
  "operant_fi",
  "operant_vi",
  "extinction",
  "spontaneous_recovery",
  "discrimination",
  "shaping",
  "scent_detection"
] as const;

export type ExperimentType = typeof experimentTypes[number];

// Reinforcement Schedules
export const reinforcementSchedules = [
  "continuous",
  "fixed_ratio",
  "variable_ratio",
  "fixed_interval",
  "variable_interval"
] as const;

export type ReinforcementSchedule = typeof reinforcementSchedules[number];

// Experiment Configuration Schema
export const experimentConfigSchema = z.object({
  type: z.enum(experimentTypes),
  name: z.string(),
  description: z.string().optional(),
  parameters: z.object({
    schedule: z.enum(reinforcementSchedules).optional(),
    ratio: z.number().optional(),
    interval: z.number().optional(),
    tone_duration: z.number().optional(),
    food_pairing: z.boolean().optional(),
    shock_duration: z.number().optional(),
    stimulus_a: z.string().optional(),
    stimulus_b: z.string().optional(),
    target_behavior: z.string().optional(),
    scent_locations: z.array(z.number()).optional(),
  }).optional(),
});

export type ExperimentConfig = z.infer<typeof experimentConfigSchema>;

// Session Event Schema
export const sessionEventSchema = z.object({
  timestamp: z.number(),
  type: z.enum([
    "response",
    "reinforcement",
    "manual_reinforcement",
    "tone",
    "food",
    "shock",
    "fear_response",
    "stimulus_a",
    "stimulus_b",
    "correct_response",
    "incorrect_response",
    "scent_found",
    "conditioned_response",
    "light",
    "learning_event",
    "extinction_event",
    "response_during_cs",
    "response_pre_cs",
    "pre_cs_rate",
    "during_cs_rate",
    "suppression_ratio"
  ]),
  value: z.any().optional(),
});

export type SessionEvent = z.infer<typeof sessionEventSchema>;

// Session Data Schema
export const sessionDataSchema = z.object({
  id: z.string().optional(),
  experimentId: z.string(),
  config: experimentConfigSchema,
  events: z.array(sessionEventSchema),
  startTime: z.number(),
  endTime: z.number().optional(),
  statistics: z.object({
    totalResponses: z.number(),
    reinforcements: z.number(),
    responseRate: z.number(),
    correctResponses: z.number().optional(),
    incorrectResponses: z.number().optional(),
    latency: z.number().optional(),
  }),
});

export type SessionData = z.infer<typeof sessionDataSchema>;

// Pre-configured Experiments
export interface PreConfiguredExperiment {
  id: string;
  type: ExperimentType;
  name: string;
  description: string;
  learningObjectives: string[];
  config: ExperimentConfig;
}

// Export Request Schema
export const exportRequestSchema = z.object({
  sessionId: z.string(),
  format: z.enum(["csv", "pdf"]),
});

export type ExportRequest = z.infer<typeof exportRequestSchema>;

// Email Submission Schema
export const emailSubmissionSchema = z.object({
  sessionId: z.string(),
  professorEmail: z.string().email(),
  studentName: z.string(),
  courseName: z.string().optional(),
  notes: z.string().optional(),
});

export type EmailSubmission = z.infer<typeof emailSubmissionSchema>;

// Insert schemas for API requests
export const insertExperimentConfigSchema = experimentConfigSchema;
export const insertSessionDataSchema = sessionDataSchema;

export type InsertExperimentConfig = z.infer<typeof insertExperimentConfigSchema>;
export type InsertSessionData = z.infer<typeof insertSessionDataSchema>;
