/**
 * Narration sequencing system for CHRONOS Documentary Mode.
 *
 * Builds an ordered list of steps from a SimulationResult.
 * Each step describes what to narrate (speech text) and what to reveal
 * (which UI element becomes visible).
 *
 * Designed to be consumed by useNarrationSequencer + useSpeechSynthesis hooks.
 * Modular so it can later support Gemini voice models instead of Web Speech API.
 */

import type { SimulationResult, Consequences } from "@/types/simulation";

// ── Step types ──

export type NarrationStepKind =
  | "title"
  | "premise"
  | "summary"
  | "divergence"
  | "timeline-event"
  | "scene"
  | "consequences"
  | "region"
  | "finale";

export interface NarrationStep {
  /** Unique id within the sequence */
  id: string;
  /** Kind of step — determines what to reveal */
  kind: NarrationStepKind;
  /** Text the narrator should speak */
  narrationText: string;
  /** Index into timeline / scenes arrays (only for those kinds) */
  index?: number;
  /** Consequence category key */
  consequenceKey?: keyof Consequences;
  /** Region name to highlight on the map */
  regionName?: string;
}

// ── Visibility / playback state exposed by the sequencer ──

export interface NarrationState {
  /** Current status */
  status: "idle" | "playing" | "paused" | "finished";
  /** Index of the current step (into the steps array) */
  currentStepIndex: number;
  /** Progress 0-1 */
  progress: number;
  /** Number of timeline events visible (progressive reveal) */
  visibleTimelineCount: number;
  /** Number of scenes visible */
  visibleSceneCount: number;
  /** Set of consequence category keys that are visible */
  visibleConsequences: Set<string>;
  /** Set of region names currently highlighted */
  highlightedRegions: Set<string>;
  /** Whether the divergence section is visible */
  divergenceVisible: boolean;
  /** Whether the summary section is visible */
  summaryVisible: boolean;
  /** Whether the title/premise is visible */
  titleVisible: boolean;
  /** Whether the finale (chat) is visible */
  finaleVisible: boolean;
}

// ── Sequence builder ──

/**
 * Build the narration sequence from a simulation result.
 *
 * Uses SHORT voiceLine fields when available (max ~15 words) for punchy
 * documentary-style spoken commentary. Falls back to truncated descriptions.
 *
 * Interleaving strategy — timeline events are the backbone, with scenes
 * and regions inserted at natural breakpoints to create a coordinated
 * multimodal storytelling flow:
 *
 *   1. Title (short)
 *   2. Premise (short)
 *   3. Divergence point
 *   4. Summary (truncated)
 *   5. Timeline events interleaved with scenes and region highlights
 *   6. Remaining consequences
 *   7. Finale
 */
export function buildNarrationSequence(
  result: SimulationResult
): NarrationStep[] {
  const steps: NarrationStep[] = [];

  // Helper: truncate text for speech (max ~25 words)
  function shortText(text: string, maxWords = 25): string {
    const words = text.split(/\s+/);
    if (words.length <= maxWords) return text;
    return words.slice(0, maxWords).join(" ") + "…";
  }

  // 1. Title
  steps.push({
    id: "title",
    kind: "title",
    narrationText: result.title,
  });

  // 2. Premise (already short by design)
  steps.push({
    id: "premise",
    kind: "premise",
    narrationText: result.premise,
  });

  // 3. Divergence
  if (result.divergencePoint) {
    const dp = result.divergencePoint;
    steps.push({
      id: "divergence",
      kind: "divergence",
      narrationText: `${dp.year}. ${shortText(dp.title + ". " + dp.description, 30)}`,
    });
  }

  // 4. Summary (truncated for voice — full text shown in UI)
  steps.push({
    id: "summary",
    kind: "summary",
    narrationText: shortText(result.summary, 35),
  });

  // 5. Interleaved timeline / scenes / regions
  //    Strategy: for every ~2-3 timeline events, insert a scene or region
  const scenes = [...result.scenes];
  const regions = [...result.regions];
  let sceneIdx = 0;
  let regionIdx = 0;

  result.timeline.forEach((event, i) => {
    // Timeline event — use voiceLine if available, else short fallback
    const voiceText =
      event.voiceLine ||
      shortText(`${event.year}. ${event.event}`, 20);
    steps.push({
      id: `timeline-${i}`,
      kind: "timeline-event",
      narrationText: voiceText,
      index: i,
    });

    // After every 2nd event, insert a scene
    if ((i + 1) % 2 === 0 && sceneIdx < scenes.length) {
      const scene = scenes[sceneIdx];
      steps.push({
        id: `scene-${sceneIdx}`,
        kind: "scene",
        narrationText: scene.voiceLine || shortText(scene.title + ". " + scene.description, 20),
        index: sceneIdx,
      });
      sceneIdx++;
    }

    // After every 3rd event, highlight a region
    if ((i + 1) % 3 === 0 && regionIdx < regions.length) {
      const region = regions[regionIdx];
      steps.push({
        id: `region-${regionIdx}`,
        kind: "region",
        narrationText: region.voiceLine || shortText(`${region.name}. ${region.change}`, 20),
        index: regionIdx,
        regionName: region.name,
      });
      regionIdx++;
    }
  });

  // Any remaining scenes
  while (sceneIdx < scenes.length) {
    const scene = scenes[sceneIdx];
    steps.push({
      id: `scene-${sceneIdx}`,
      kind: "scene",
      narrationText: scene.voiceLine || shortText(scene.title, 15),
      index: sceneIdx,
    });
    sceneIdx++;
  }

  // Any remaining regions
  while (regionIdx < regions.length) {
    const region = regions[regionIdx];
    steps.push({
      id: `region-${regionIdx}`,
      kind: "region",
      narrationText: region.voiceLine || shortText(`${region.name}. ${region.change}`, 20),
      index: regionIdx,
      regionName: region.name,
    });
    regionIdx++;
  }

  // 6. Consequences — one short step per category
  const categories: (keyof Consequences)[] = [
    "politics",
    "technology",
    "culture",
    "economy",
  ];
  const categoryVoice: Record<keyof Consequences, string> = {
    politics: "The political landscape is transformed.",
    technology: "Technology takes a radically different path.",
    culture: "Culture evolves in unexpected directions.",
    economy: "The global economy is reshaped entirely.",
  };

  for (const key of categories) {
    const items = result.consequences[key];
    if (items.length > 0) {
      steps.push({
        id: `consequences-${key}`,
        kind: "consequences",
        narrationText: categoryVoice[key],
        consequenceKey: key,
      });
    }
  }

  // 7. Finale
  steps.push({
    id: "finale",
    kind: "finale",
    narrationText: "The documentary concludes. History was never set in stone.",
  });

  return steps;
}

/**
 * Compute the initial narration state (nothing visible yet).
 */
export function initialNarrationState(): NarrationState {
  return {
    status: "idle",
    currentStepIndex: -1,
    progress: 0,
    visibleTimelineCount: 0,
    visibleSceneCount: 0,
    visibleConsequences: new Set(),
    highlightedRegions: new Set(),
    divergenceVisible: false,
    summaryVisible: false,
    titleVisible: false,
    finaleVisible: false,
  };
}

/**
 * Given the current step, produce the updated narration state.
 * This is cumulative — elements revealed stay revealed.
 */
export function applyStep(
  prev: NarrationState,
  step: NarrationStep,
  stepIndex: number,
  totalSteps: number
): NarrationState {
  const next: NarrationState = {
    ...prev,
    currentStepIndex: stepIndex,
    progress: (stepIndex + 1) / totalSteps,
    visibleConsequences: new Set(prev.visibleConsequences),
    highlightedRegions: new Set(prev.highlightedRegions),
  };

  switch (step.kind) {
    case "title":
      next.titleVisible = true;
      break;
    case "premise":
      next.titleVisible = true;
      break;
    case "divergence":
      next.divergenceVisible = true;
      break;
    case "summary":
      next.summaryVisible = true;
      break;
    case "timeline-event":
      if (step.index !== undefined) {
        next.visibleTimelineCount = Math.max(
          prev.visibleTimelineCount,
          step.index + 1
        );
      }
      break;
    case "scene":
      if (step.index !== undefined) {
        next.visibleSceneCount = Math.max(
          prev.visibleSceneCount,
          step.index + 1
        );
      }
      break;
    case "consequences":
      if (step.consequenceKey) {
        next.visibleConsequences.add(step.consequenceKey);
      }
      break;
    case "region":
      if (step.regionName) {
        next.highlightedRegions.add(step.regionName);
      }
      break;
    case "finale":
      next.finaleVisible = true;
      break;
  }

  return next;
}
