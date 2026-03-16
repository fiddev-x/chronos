/**
 * useHeroVideo — manages async video generation for hero scenes.
 *
 * Initiates a Veo video generation request for the hero scene,
 * then polls for completion. Falls back to Ken Burns storyboard
 * if video generation is unavailable or fails.
 */

"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { VIDEO_CONFIG } from "@/lib/mediaConfig";

export type HeroVideoStatus =
  | "idle"
  | "disabled"
  | "queued"
  | "generating"
  | "ready"
  | "failed";

export interface HeroVideoState {
  status: HeroVideoStatus;
  /** Data URL for the generated video */
  videoUrl?: string;
  mimeType?: string;
  /** Error or status message */
  message?: string;
}

export interface UseHeroVideoReturn {
  state: HeroVideoState;
  /** Manually trigger video generation */
  generate: (prompt: string, imageBase64?: string) => void;
}

export function useHeroVideo(
  /** Only generate if this flag is true */
  enabled: boolean
): UseHeroVideoReturn {
  const [state, setState] = useState<HeroVideoState>({ status: "idle" });
  const operationRef = useRef<string | null>(null);
  const pollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pollStartRef = useRef<number>(0);
  const abortRef = useRef<AbortController | null>(null);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (pollTimerRef.current) clearTimeout(pollTimerRef.current);
      abortRef.current?.abort();
    };
  }, []);

  const pollForResult = useCallback(async () => {
    if (!operationRef.current) return;

    // Check max poll duration
    if (Date.now() - pollStartRef.current > VIDEO_CONFIG.maxPollDurationMs) {
      setState({
        status: "failed",
        message: "Video generation timed out. Using storyboard fallback.",
      });
      operationRef.current = null;
      return;
    }

    try {
      const res = await fetch("/api/media/video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "poll",
          operationName: operationRef.current,
        }),
        signal: abortRef.current?.signal,
      });

      const data = await res.json();

      if (data.status === "ready" && data.videoBase64) {
        const dataUrl = `data:${data.mimeType || "video/mp4"};base64,${data.videoBase64}`;
        setState({
          status: "ready",
          videoUrl: dataUrl,
          mimeType: data.mimeType || "video/mp4",
        });
        operationRef.current = null;

        if (process.env.NODE_ENV === "development") {
          console.info("[useHeroVideo] Video ready!");
        }
        return;
      }

      if (data.status === "failed" || (data.success === false && data.status !== "generating")) {
        setState({
          status: "failed",
          message: data.error || "Video generation failed.",
        });
        operationRef.current = null;
        return;
      }

      // Still generating — schedule next poll
      setState({ status: "generating" });
      pollTimerRef.current = setTimeout(pollForResult, VIDEO_CONFIG.pollIntervalMs);
    } catch (err) {
      if (abortRef.current?.signal.aborted) return;
      // Network error during poll — retry
      pollTimerRef.current = setTimeout(pollForResult, VIDEO_CONFIG.pollIntervalMs * 2);
    }
  }, []);

  const generate = useCallback(
    async (prompt: string, imageBase64?: string) => {
      if (!enabled) {
        setState({ status: "disabled", message: "Video generation not enabled." });
        return;
      }

      setState({ status: "queued" });
      abortRef.current = new AbortController();

      try {
        const requestBody: Record<string, unknown> = {
          action: "generate",
          prompt,
        };
        if (imageBase64) {
          requestBody.imageBase64 = imageBase64;
        }

        const res = await fetch("/api/media/video", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(requestBody),
          signal: abortRef.current.signal,
        });

        const data = await res.json();

        // Video returned inline (synchronous)
        if (data.status === "ready" && data.videoBase64) {
          const dataUrl = `data:${data.mimeType || "video/mp4"};base64,${data.videoBase64}`;
          setState({
            status: "ready",
            videoUrl: dataUrl,
            mimeType: data.mimeType || "video/mp4",
          });
          return;
        }

        // Async — start polling
        if (data.status === "queued" && data.operationName) {
          operationRef.current = data.operationName;
          pollStartRef.current = Date.now();
          setState({ status: "generating" });

          if (process.env.NODE_ENV === "development") {
            console.info(`[useHeroVideo] Polling operation: ${data.operationName}`);
          }

          pollTimerRef.current = setTimeout(pollForResult, VIDEO_CONFIG.pollIntervalMs);
          return;
        }

        // Not configured or other failure — disable gracefully
        if (data.success === false) {
          const fallbackMsg = data.issue?.message || data.error || "Video generation unavailable.";
          setState({
            status: data.issue?.kind === "configuration" ? "disabled" : "failed",
            message: fallbackMsg,
          });
          return;
        }

        setState({ status: "failed", message: "Unexpected video API response." });
      } catch (err) {
        if (abortRef.current?.signal.aborted) return;
        setState({
          status: "failed",
          message: err instanceof Error ? err.message : "Network error",
        });
      }
    },
    [enabled, pollForResult]
  );

  return { state, generate };
}
