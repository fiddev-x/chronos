import { z } from "zod";

// ── Zod schemas for validating Gemini responses ──

export const TimelineEventSchema = z.object({
  year: z.string(),
  event: z.string(),
  impact: z.string(),
  voiceLine: z.string().optional().default(""),
});

export const ConsequencesSchema = z.object({
  politics: z.array(z.string()),
  technology: z.array(z.string()),
  culture: z.array(z.string()),
  economy: z.array(z.string()),
});

export const RegionSchema = z.object({
  name: z.string(),
  change: z.string(),
  importance: z.enum(["high", "medium", "low"]).optional().default("medium"),
  voiceLine: z.string().optional().default(""),
});

/**
 * Coerce stringy booleans ("true"/"false") that Gemini sometimes returns
 * into real booleans. Falls back to `false` for anything unexpected.
 */
const coerceBoolean = z.preprocess(
  (val) =>
    typeof val === "boolean"
      ? val
      : typeof val === "string"
      ? val.toLowerCase() === "true"
      : false,
  z.boolean()
);

export const SceneSchema = z.object({
  title: z.string(),
  description: z.string(),
  imagePrompt: z.string(),
  imageUrl: z.string().optional().default(""),
  voiceLine: z.string().optional().default(""),
  isHeroScene: coerceBoolean.optional().default(false),
});

export const DivergencePointSchema = z.object({
  year: z.string(),
  title: z.string(),
  description: z.string(),
  realHistory: z.string(),
  alternateHistory: z.string(),
});

export const SimulationResultSchema = z.object({
  title: z.string(),
  premise: z.string(),
  divergencePoint: DivergencePointSchema,
  summary: z.string(),
  timeline: z.array(TimelineEventSchema).min(1),
  consequences: ConsequencesSchema,
  regions: z.array(RegionSchema).min(1),
  scenes: z.array(SceneSchema).min(1),
  followUpQuestions: z.array(z.string()),
});

// ── TypeScript types derived from Zod schemas ──

export type TimelineEvent = z.infer<typeof TimelineEventSchema>;
export type Consequences = z.infer<typeof ConsequencesSchema>;
export type Region = z.infer<typeof RegionSchema>;
export type Scene = z.infer<typeof SceneSchema>;
export type DivergencePoint = z.infer<typeof DivergencePointSchema>;
export type SimulationResult = z.infer<typeof SimulationResultSchema>;

// ── Chat types ──

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

// ── API request/response types ──

export interface SimulateRequest {
  prompt: string;
}

export interface SimulateResponse {
  success: boolean;
  data?: SimulationResult;
  error?: string;
}

export interface ChatRequest {
  message: string;
  context: SimulationResult;
  history: ChatMessage[];
}

export interface ChatResponse {
  success: boolean;
  reply?: string;
  error?: string;
}
