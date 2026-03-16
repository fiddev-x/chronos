/**
 * useVoicePlayback — TTS-powered voice playback with browser speech fallback.
 *
 * Attempts to use Google Cloud TTS via /api/media/tts for high-quality
 * documentary narration. Falls back gracefully to browser Web Speech API
 * when TTS is unavailable.
 *
 * Features:
 * - Pre-fetches upcoming narration steps in the background
 * - Caches generated audio as blob URLs for instant replay
 * - Seamless fallback: TTS → browser speech → timed text display
 * - Same interface as useSpeechSynthesis for drop-in replacement
 */

"use client";

import { useCallback, useRef, useState, useEffect } from "react";
import { isMediaFailureResponse } from "@/types/media";
import { useSpeechSynthesis } from "./useSpeechSynthesis";
import type { SpeechControls } from "./useSpeechSynthesis";
import type { MediaIssue } from "@/types/media";

export interface VoicePlaybackOptions {
  /** Called when the current utterance finishes */
  onEnd?: () => void;
  /** Called on error */
  onError?: (error: string) => void;
}

export interface VoicePlaybackControls extends SpeechControls {
  /** Pre-fetch TTS audio for upcoming texts */
  prefetch: (texts: string[]) => void;
  /** Whether TTS is available (null = unknown, true/false = tested) */
  ttsAvailable: boolean | null;
  /** Last structured TTS issue returned by the server */
  ttsIssue: MediaIssue | null;
  /** Which engine is active: "tts", "browser", or "timed" */
  activeEngine: "tts" | "browser" | "timed";
}

interface TtsFetchResult {
  url: string | null;
  issue: MediaIssue | null;
}

export function useVoicePlayback(
  options: VoicePlaybackOptions = {}
): VoicePlaybackControls {
  const { onEnd, onError } = options;

  // State
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [ttsAvailable, setTtsAvailable] = useState<boolean | null>(null);
  const [ttsIssue, setTtsIssue] = useState<MediaIssue | null>(null);
  const [activeEngine, setActiveEngine] = useState<"tts" | "browser" | "timed">(
    "tts"
  );

  // Refs
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCacheRef = useRef(new Map<string, string>()); // text → blob URL
  const prefetchingRef = useRef(new Set<string>()); // currently prefetching
  const onEndRef = useRef(onEnd);
  const onErrorRef = useRef(onError);
  const timedTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    onEndRef.current = onEnd;
  }, [onEnd]);
  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  // Browser speech fallback
  const browserSpeech = useSpeechSynthesis({
    onEnd: () => {
      setIsSpeaking(false);
      setIsPaused(false);
      onEndRef.current?.();
    },
    onError: (err) => onErrorRef.current?.(err),
    rate: 1.0,
  });

  // ── TTS fetch ──

  const fetchTTS = useCallback(
    async (text: string): Promise<TtsFetchResult> => {
      // Return cached blob URL
      if (audioCacheRef.current.has(text)) {
        return { url: audioCacheRef.current.get(text)!, issue: null };
      }

      // Skip if already prefetching
      if (prefetchingRef.current.has(text)) {
        // Wait for prefetch to complete
        for (let i = 0; i < 50; i++) {
          await new Promise((r) => setTimeout(r, 200));
          if (audioCacheRef.current.has(text)) {
            return { url: audioCacheRef.current.get(text)!, issue: null };
          }
          if (!prefetchingRef.current.has(text)) break;
        }
        return { url: audioCacheRef.current.get(text) || null, issue: null };
      }

      prefetchingRef.current.add(text);

      try {
        const res = await fetch("/api/media/tts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text }),
        });

        if (!res.ok) {
          const data = await res.json().catch(() => null);
          prefetchingRef.current.delete(text);
          return {
            url: null,
            issue: isMediaFailureResponse(data) ? data.issue ?? null : null,
          };
        }

        const data = await res.json();
        if (!data.success || !data.audioBase64) {
          prefetchingRef.current.delete(text);
          return { url: null, issue: null };
        }

        // Convert base64 to blob URL
        const binary = atob(data.audioBase64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
          bytes[i] = binary.charCodeAt(i);
        }
        const blob = new Blob([bytes], {
          type: data.mimeType || "audio/mpeg",
        });
        const blobUrl = URL.createObjectURL(blob);

        audioCacheRef.current.set(text, blobUrl);
        prefetchingRef.current.delete(text);
        setTtsAvailable(true);
        setTtsIssue(null);
        return { url: blobUrl, issue: null };
      } catch {
        prefetchingRef.current.delete(text);
        return { url: null, issue: null };
      }
    },
    []
  );

  // ── Play audio from blob URL ──

  const playAudio = useCallback(
    (url: string, fallbackText: string) => {
      // Cancel any current playback
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      browserSpeech.cancel();

      const audio = new Audio(url);
      audioRef.current = audio;

      audio.onplay = () => {
        setIsSpeaking(true);
        setIsPaused(false);
        setActiveEngine("tts");
      };

      audio.onended = () => {
        setIsSpeaking(false);
        setIsPaused(false);
        audioRef.current = null;
        onEndRef.current?.();
      };

      audio.onerror = () => {
        // Fallback to browser speech
        audioRef.current = null;
        setActiveEngine("browser");
        browserSpeech.speak(fallbackText);
      };

      audio.play().catch(() => {
        // Autoplay blocked or error — fall back
        audioRef.current = null;
        setActiveEngine("browser");
        browserSpeech.speak(fallbackText);
      });
    },
    [browserSpeech]
  );

  // ── Public: speak ──

  const speak = useCallback(
    (text: string) => {
      // Cancel any current playback
      if (timedTimeoutRef.current) {
        clearTimeout(timedTimeoutRef.current);
        timedTimeoutRef.current = null;
      }
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      browserSpeech.cancel();

      setIsSpeaking(true);
      setIsPaused(false);

      // 1. Check TTS cache — instant playback
      const cachedUrl = audioCacheRef.current.get(text);
      if (cachedUrl) {
        playAudio(cachedUrl, text);
        return;
      }

      // 2. If TTS previously failed, skip to browser speech
      if (ttsAvailable === false) {
        if (browserSpeech.supported) {
          setActiveEngine("browser");
          browserSpeech.speak(text);
        } else {
          // Timed text fallback
          setActiveEngine("timed");
          const wordCount = text.split(/\s+/).length;
          const durationMs = Math.max(1500, wordCount * 200);
          timedTimeoutRef.current = setTimeout(() => {
            setIsSpeaking(false);
            onEndRef.current?.();
          }, durationMs);
        }
        return;
      }

      // 3. Try fetching TTS, fall back on failure
      fetchTTS(text).then((result) => {
        if (result.url) {
          playAudio(result.url, text);
        } else {
          setTtsAvailable(false);
          setTtsIssue(result.issue);
          if (browserSpeech.supported) {
            setActiveEngine("browser");
            browserSpeech.speak(text);
          } else {
            setActiveEngine("timed");
            const wordCount = text.split(/\s+/).length;
            const durationMs = Math.max(1500, wordCount * 200);
            timedTimeoutRef.current = setTimeout(() => {
              setIsSpeaking(false);
              onEndRef.current?.();
            }, durationMs);
          }
        }
      });
    },
    [browserSpeech, fetchTTS, playAudio, ttsAvailable]
  );

  // ── Public: pause / resume / cancel ──

  const pause = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      setIsPaused(true);
    } else {
      browserSpeech.pause();
      setIsPaused(true);
    }
  }, [browserSpeech]);

  const resume = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.play();
      setIsPaused(false);
    } else {
      browserSpeech.resume();
      setIsPaused(false);
    }
  }, [browserSpeech]);

  const cancel = useCallback(() => {
    if (timedTimeoutRef.current) {
      clearTimeout(timedTimeoutRef.current);
      timedTimeoutRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    browserSpeech.cancel();
    setIsSpeaking(false);
    setIsPaused(false);
  }, [browserSpeech]);

  // ── Public: prefetch ──

  const prefetch = useCallback(
    (texts: string[]) => {
      // Prefetch sequentially with small delays to avoid overwhelming the API
      let i = 0;
      const fetchNext = () => {
        if (i >= texts.length) return;
        const text = texts[i];
        i++;
        if (!audioCacheRef.current.has(text)) {
          fetchTTS(text).then((result) => {
            // Stop prefetching if TTS failed (API unavailable)
            if (!result.url) {
              setTtsAvailable(false);
              setTtsIssue(result.issue);
              return;
            }
            setTimeout(fetchNext, 100);
          });
        } else {
          setTimeout(fetchNext, 10);
        }
      };
      fetchNext();
    },
    [fetchTTS]
  );

  const setRate = useCallback(
    (rate: number) => {
      browserSpeech.setRate(rate);
    },
    [browserSpeech]
  );

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (timedTimeoutRef.current) {
        clearTimeout(timedTimeoutRef.current);
      }
      // Revoke blob URLs
      audioCacheRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  return {
    supported: true, // Always supported (at minimum via timed fallback)
    isSpeaking,
    isPaused,
    speak,
    pause,
    resume,
    cancel,
    setRate,
    prefetch,
    ttsAvailable,
    ttsIssue,
    activeEngine,
  };
}
