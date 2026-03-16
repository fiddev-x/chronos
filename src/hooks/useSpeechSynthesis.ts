/**
 * useSpeechSynthesis — Web Speech API wrapper for CHRONOS narration.
 *
 * Provides speak / pause / resume / cancel with callbacks for
 * utterance boundaries. Falls back gracefully when speech synthesis
 * is unavailable (e.g. headless browsers).
 *
 * Designed to be swappable with a Gemini voice model adapter later.
 */

"use client";

import { useCallback, useRef, useState, useEffect } from "react";

export interface SpeechOptions {
  /** Called when the current utterance finishes */
  onEnd?: () => void;
  /** Called on error */
  onError?: (error: string) => void;
  /** Speech rate 0.1-10, default 1 */
  rate?: number;
  /** Pitch 0-2, default 1 */
  pitch?: number;
}

export interface SpeechControls {
  /** Whether Web Speech API is available */
  supported: boolean;
  /** Whether speech is currently playing */
  isSpeaking: boolean;
  /** Whether speech is paused */
  isPaused: boolean;
  /** Speak the given text; cancels any in-progress speech first */
  speak: (text: string) => void;
  /** Pause current speech */
  pause: () => void;
  /** Resume paused speech */
  resume: () => void;
  /** Cancel all speech */
  cancel: () => void;
  /** Set speech rate */
  setRate: (rate: number) => void;
}

export function useSpeechSynthesis(options: SpeechOptions = {}): SpeechControls {
  const { onEnd, onError, rate: initialRate = 1, pitch = 1 } = options;
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [rate, setRate] = useState(initialRate);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const onEndRef = useRef(onEnd);
  const onErrorRef = useRef(onError);

  // Keep callback refs current
  useEffect(() => {
    onEndRef.current = onEnd;
  }, [onEnd]);
  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  const supported =
    typeof window !== "undefined" && "speechSynthesis" in window;

  const cancel = useCallback(() => {
    if (!supported) return;
    window.speechSynthesis.cancel();
    utteranceRef.current = null;
    setIsSpeaking(false);
    setIsPaused(false);
  }, [supported]);

  const speak = useCallback(
    (text: string) => {
      if (!supported) {
        // Fallback: just fire onEnd after a simulated delay
        setIsSpeaking(true);
        const wordCount = text.split(/\s+/).length;
        const durationMs = Math.max(1500, wordCount * 200); // ~300 wpm
        setTimeout(() => {
          setIsSpeaking(false);
          onEndRef.current?.();
        }, durationMs);
        return;
      }

      // Cancel any in-progress speech
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = rate;
      utterance.pitch = pitch;
      utterance.lang = "en-US";

      // Pick a good voice if available
      const voices = window.speechSynthesis.getVoices();
      const preferred = voices.find(
        (v) =>
          v.lang.startsWith("en") &&
          (v.name.includes("Google") ||
            v.name.includes("Samantha") ||
            v.name.includes("Daniel") ||
            v.name.includes("Karen"))
      );
      if (preferred) utterance.voice = preferred;

      utterance.onstart = () => {
        setIsSpeaking(true);
        setIsPaused(false);
      };

      utterance.onend = () => {
        setIsSpeaking(false);
        setIsPaused(false);
        utteranceRef.current = null;
        onEndRef.current?.();
      };

      utterance.onerror = (e) => {
        // "interrupted" is normal when we cancel to move to next step
        if (e.error === "interrupted" || e.error === "canceled") {
          return;
        }
        setIsSpeaking(false);
        setIsPaused(false);
        onErrorRef.current?.(e.error);
      };

      utteranceRef.current = utterance;
      window.speechSynthesis.speak(utterance);
    },
    [supported, rate, pitch]
  );

  const pause = useCallback(() => {
    if (!supported) return;
    window.speechSynthesis.pause();
    setIsPaused(true);
  }, [supported]);

  const resume = useCallback(() => {
    if (!supported) return;
    window.speechSynthesis.resume();
    setIsPaused(false);
  }, [supported]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (supported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [supported]);

  return {
    supported,
    isSpeaking,
    isPaused,
    speak,
    pause,
    resume,
    cancel,
    setRate,
  };
}
