/**
 * useNarrationSequencer — orchestrates step-by-step playback of the
 * CHRONOS documentary narration, driving both speech and UI reveals.
 *
 * Uses useVoicePlayback which tries Google Cloud TTS for high-quality
 * voice and falls back to browser speech synthesis.
 */

"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import type { MediaIssue } from "@/types/media";
import type { SimulationResult } from "@/types/simulation";
import {
  buildNarrationSequence,
  initialNarrationState,
  applyStep,
  type NarrationStep,
  type NarrationState,
} from "@/lib/narration";
import { useVoicePlayback } from "./useVoicePlayback";

export interface NarrationSequencer {
  /** Current narration/visibility state */
  state: NarrationState;
  /** Full list of steps */
  steps: NarrationStep[];
  /** Start or resume playback */
  play: () => void;
  /** Pause playback (speech + step progression) */
  pause: () => void;
  /** Skip to next step */
  skip: () => void;
  /** Restart from beginning */
  restart: () => void;
  /** Jump to a specific step */
  jumpTo: (stepIndex: number) => void;
  /** Whether speech synthesis is available */
  speechSupported: boolean;
  /** Current narration text being spoken */
  currentText: string;
  /** Whether TTS is available (null = untested) */
  ttsAvailable: boolean | null;
  /** Last structured TTS issue returned by the server */
  ttsIssue: MediaIssue | null;
  /** Which voice engine is active */
  activeVoiceEngine: "tts" | "browser" | "timed";
}

export function useNarrationSequencer(
  result: SimulationResult | null
): NarrationSequencer {
  const [steps, setSteps] = useState<NarrationStep[]>([]);
  const [state, setState] = useState<NarrationState>(initialNarrationState());
  const [currentText, setCurrentText] = useState("");

  // Refs to avoid stale closures
  const stepsRef = useRef(steps);
  const stateRef = useRef(state);
  stepsRef.current = steps;
  stateRef.current = state;

  // Advance to next step
  const advanceToStep = useCallback((stepIndex: number) => {
    const currentSteps = stepsRef.current;
    if (stepIndex >= currentSteps.length) {
      // Finished
      setState((prev) => ({ ...prev, status: "finished", progress: 1 }));
      setCurrentText("");
      return null;
    }

    const step = currentSteps[stepIndex];
    setState((prev) => applyStep(prev, step, stepIndex, currentSteps.length));
    setCurrentText(step.narrationText);
    return step;
  }, []);

  // Speech synthesis with onEnd callback to advance
  const onSpeechEnd = useCallback(() => {
    const currentState = stateRef.current;
    if (currentState.status !== "playing") return;
    const nextIndex = currentState.currentStepIndex + 1;
    const step = advanceToStep(nextIndex);
    if (step) {
      // Small pause between steps for dramatic pacing
      setTimeout(() => {
        speechRef.current.speak(step.narrationText);
      }, 400);
    }
  }, [advanceToStep]);

  const speech = useVoicePlayback({
    onEnd: onSpeechEnd,
  });

  // Keep a ref for speech to avoid circular dependency
  const speechRef = useRef(speech);
  speechRef.current = speech;

  // Build steps when result changes
  useEffect(() => {
    if (result) {
      const newSteps = buildNarrationSequence(result);
      setSteps(newSteps);
      setState(initialNarrationState());
      setCurrentText("");

      // Pre-fetch TTS audio for all steps in the background
      if (newSteps.length > 0) {
        speechRef.current.prefetch(
          newSteps.map((s) => s.narrationText)
        );
      }
    }
  }, [result]);

  const play = useCallback(() => {
    const currentState = stateRef.current;
    const currentSteps = stepsRef.current;

    if (currentSteps.length === 0) return;

    if (currentState.status === "paused") {
      // Resume
      setState((prev) => ({ ...prev, status: "playing" }));
      speechRef.current.resume();
      return;
    }

    if (
      currentState.status === "idle" ||
      currentState.status === "finished"
    ) {
      // Start from beginning or restart
      const startIndex = currentState.status === "finished" ? 0 : 0;
      const freshState = initialNarrationState();
      freshState.status = "playing";

      const step = currentSteps[startIndex];
      const applied = applyStep(
        freshState,
        step,
        startIndex,
        currentSteps.length
      );
      applied.status = "playing";
      setState(applied);
      setCurrentText(step.narrationText);
      speechRef.current.speak(step.narrationText);
      return;
    }

    // Already playing — no-op
  }, []);

  const pause = useCallback(() => {
    setState((prev) => ({ ...prev, status: "paused" }));
    speechRef.current.pause();
  }, []);

  const skip = useCallback(() => {
    const currentState = stateRef.current;
    const currentSteps = stepsRef.current;

    speechRef.current.cancel();

    const nextIndex = currentState.currentStepIndex + 1;
    if (nextIndex >= currentSteps.length) {
      setState((prev) => ({ ...prev, status: "finished", progress: 1 }));
      setCurrentText("");
      return;
    }

    const step = advanceToStep(nextIndex);
    if (step && currentState.status === "playing") {
      speechRef.current.speak(step.narrationText);
    }
  }, [advanceToStep]);

  const restart = useCallback(() => {
    speechRef.current.cancel();
    const currentSteps = stepsRef.current;

    if (currentSteps.length === 0) return;

    const freshState = initialNarrationState();
    freshState.status = "playing";

    const step = currentSteps[0];
    const applied = applyStep(freshState, step, 0, currentSteps.length);
    applied.status = "playing";
    setState(applied);
    setCurrentText(step.narrationText);

    setTimeout(() => {
      speechRef.current.speak(step.narrationText);
    }, 200);
  }, []);

  const jumpTo = useCallback(
    (stepIndex: number) => {
      const currentSteps = stepsRef.current;
      if (stepIndex < 0 || stepIndex >= currentSteps.length) return;

      speechRef.current.cancel();

      // Rebuild state by applying all steps up to stepIndex
      let accState = initialNarrationState();
      accState.status = stateRef.current.status === "idle" ? "playing" : stateRef.current.status;

      for (let i = 0; i <= stepIndex; i++) {
        accState = applyStep(accState, currentSteps[i], i, currentSteps.length);
      }
      accState.status =
        stateRef.current.status === "idle" ? "playing" : stateRef.current.status;
      setState(accState);

      const step = currentSteps[stepIndex];
      setCurrentText(step.narrationText);
      if (accState.status === "playing") {
        speechRef.current.speak(step.narrationText);
      }
    },
    []
  );

  return {
    state,
    steps,
    play,
    pause,
    skip,
    restart,
    jumpTo,
    speechSupported: speech.supported,
    currentText,
    ttsAvailable: speech.ttsAvailable,
    ttsIssue: speech.ttsIssue,
    activeVoiceEngine: speech.activeEngine,
  };
}
