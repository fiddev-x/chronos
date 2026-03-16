/**
 * HeroVideoPlayer — cinematic hero scene player for CHRONOS.
 *
 * Supports two modes:
 *   1. Real video (Veo) — autoplay, muted, looped short clip
 *   2. Ken Burns storyboard fallback — animated zoom/pan over a still image
 *
 * Falls back gracefully: shows Ken Burns while video generates,
 * swaps in the real clip when ready.
 */

"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Play, Pause, Film, Video } from "lucide-react";
import type { Scene } from "@/types/simulation";
import type { HeroVideoStatus } from "@/hooks/useHeroVideo";

interface HeroVideoPlayerProps {
  scene: Scene;
  /** Generated image URL for the scene (from useSceneImages) */
  imageUrl?: string;
  /** Generated video URL (from useHeroVideo) */
  videoUrl?: string;
  /** Video generation status */
  videoStatus?: HeroVideoStatus;
  /** Whether the component is currently visible/active */
  isActive?: boolean;
  /** Auto-play the Ken Burns animation when visible */
  autoPlay?: boolean;
}

type PlaybackState = "idle" | "playing" | "paused" | "finished";

export default function HeroVideoPlayer({
  scene,
  imageUrl,
  videoUrl,
  videoStatus = "idle",
  isActive = true,
  autoPlay = false,
}: HeroVideoPlayerProps) {
  const [playState, setPlayState] = useState<PlaybackState>("idle");
  const [captionIndex, setCaptionIndex] = useState(-1);
  const [progress, setProgress] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const hasRealVideo = videoStatus === "ready" && !!videoUrl;
  const isVideoGenerating = videoStatus === "queued" || videoStatus === "generating";

  // Split description into caption segments (sentences)
  const captions = scene.description
    .split(/(?<=[.!?])\s+/)
    .filter((s) => s.trim().length > 0);

  const totalDuration = Math.max(8000, captions.length * 3000); // At least 8s
  const captionInterval = totalDuration / captions.length;

  // Auto-play when visible
  useEffect(() => {
    if (autoPlay && isActive && playState === "idle") {
      if (hasRealVideo) {
        videoRef.current?.play();
        setPlayState("playing");
      } else {
        startKenBurns();
      }
    }
  }, [autoPlay, isActive, hasRealVideo]); // eslint-disable-line react-hooks/exhaustive-deps

  // When real video becomes available, switch to it
  useEffect(() => {
    if (hasRealVideo && playState !== "idle") {
      // Stop Ken Burns, switch to video
      if (intervalRef.current) clearInterval(intervalRef.current);
      setPlayState("playing");
      videoRef.current?.play();
    }
  }, [hasRealVideo]); // eslint-disable-line react-hooks/exhaustive-deps

  function startKenBurns() {
    setPlayState("playing");
    setCaptionIndex(0);
    setProgress(0);

    const startTime = Date.now();
    intervalRef.current = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const p = Math.min(1, elapsed / totalDuration);
      setProgress(p);

      const ci = Math.min(
        captions.length - 1,
        Math.floor(elapsed / captionInterval)
      );
      setCaptionIndex(ci);

      if (p >= 1) {
        clearInterval(intervalRef.current!);
        setPlayState("finished");
      }
    }, 50);
  }

  function togglePlayPause() {
    if (hasRealVideo) {
      const vid = videoRef.current;
      if (!vid) return;
      if (vid.paused) {
        vid.play();
        setPlayState("playing");
      } else {
        vid.pause();
        setPlayState("paused");
      }
      return;
    }

    // Ken Burns controls
    if (playState === "idle" || playState === "finished") {
      startKenBurns();
    } else if (playState === "playing") {
      if (intervalRef.current) clearInterval(intervalRef.current);
      setPlayState("paused");
    } else if (playState === "paused") {
      const startTime = Date.now();
      intervalRef.current = setInterval(() => {
        const elapsed = Date.now() - startTime;
        const p = Math.min(1, progress + elapsed / totalDuration);
        setProgress(p);
        const ci = Math.min(
          captions.length - 1,
          Math.floor((p * totalDuration) / captionInterval)
        );
        setCaptionIndex(ci);
        if (p >= 1) {
          clearInterval(intervalRef.current!);
          setPlayState("finished");
        }
      }, 50);
      setPlayState("playing");
    }
  }

  // Cleanup
  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const isPlaying = playState === "playing";
  const hasImage = !!imageUrl;

  const statusLabel = isVideoGenerating
    ? "GENERATING CLIP…"
    : hasRealVideo
    ? "CINEMATIC CLIP"
    : playState === "finished"
    ? "COMPLETE"
    : playState === "playing"
    ? "PLAYING"
    : "READY";

  return (
    <div className="card-surface overflow-hidden">
      {/* Header badge */}
      <div className="px-5 py-3 border-b border-navy-lighter/50 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${
            isVideoGenerating ? "bg-amber-400 animate-pulse" :
            hasRealVideo ? "bg-emerald-400" :
            "bg-red-500 animate-pulse"
          }`} />
          <span className="text-[10px] font-mono uppercase tracking-wider text-foreground/60">
            {hasRealVideo ? "Hero Clip" : isVideoGenerating ? "Generating Motion Clip" : "Animated Storyboard"}
          </span>
        </div>
        <span className="text-[10px] text-muted font-mono tracking-wide">
          {statusLabel}
        </span>
      </div>

      {/* Video viewport */}
      <div
        className="relative overflow-hidden bg-navy cursor-pointer"
        style={{ aspectRatio: "16/9" }}
        onClick={togglePlayPause}
      >
        {/* Real video layer */}
        {hasRealVideo && (
          <video
            ref={videoRef}
            src={videoUrl}
            className="absolute inset-0 w-full h-full object-cover"
            muted
            loop
            playsInline
            autoPlay
          />
        )}

        {/* Ken Burns fallback layer — hidden when real video is playing */}
        {!hasRealVideo && (
          <motion.div
            className="absolute inset-0"
            animate={
              isPlaying
                ? {
                    scale: [1, 1.15],
                    x: [0, -20],
                    y: [0, -10],
                  }
                : {}
            }
            transition={
              isPlaying
                ? {
                    duration: totalDuration / 1000,
                    ease: "linear",
                  }
                : {}
            }
          >
            {hasImage ? (
              <img
                src={imageUrl}
                alt={scene.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full scene-image-placeholder relative">
                <div className="absolute inset-0 bg-gradient-to-br from-navy-light/80 via-transparent to-gold/5" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <Film className="w-12 h-12 text-gold/15" />
                </div>
              </div>
            )}
          </motion.div>
        )}

        {/* Vignette overlay */}
        <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,0,0,0.6))]" />

        {/* Top gradient (for title) */}
        <div className="absolute top-0 left-0 right-0 h-20 bg-gradient-to-b from-black/60 to-transparent pointer-events-none" />

        {/* Title */}
        <div className="absolute top-4 left-5 right-5 pointer-events-none">
          <h3 className="font-display text-lg font-bold text-white drop-shadow-lg">
            {scene.title}
          </h3>
        </div>

        {/* Video generating indicator */}
        {isVideoGenerating && (
          <div className="absolute top-4 right-5 pointer-events-none">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/50 backdrop-blur-sm border border-amber-400/30">
              <motion.div
                className="w-1.5 h-1.5 rounded-full bg-amber-400"
                animate={{ opacity: [1, 0.3, 1] }}
                transition={{ duration: 1.2, repeat: Infinity }}
              />
              <span className="text-[9px] font-mono text-amber-200/80 tracking-wider">
                MOTION CLIP
              </span>
            </div>
          </div>
        )}

        {/* Bottom gradient (for captions) */}
        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-black/80 via-black/40 to-transparent pointer-events-none" />

        {/* Animated caption (Ken Burns mode only) */}
        {!hasRealVideo && (
          <div className="absolute bottom-12 left-5 right-5 pointer-events-none">
            <AnimatePresence mode="wait">
              {captionIndex >= 0 && captionIndex < captions.length && (
                <motion.p
                  key={captionIndex}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.5 }}
                  className="text-sm text-white/90 leading-relaxed drop-shadow-lg"
                  style={{
                    textShadow: "0 2px 8px rgba(0,0,0,0.8)",
                  }}
                >
                  {captions[captionIndex]}
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Play/Pause overlay icon */}
        <AnimatePresence>
          {playState === "idle" && !hasRealVideo && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, scale: 1.2 }}
              className="absolute inset-0 flex items-center justify-center pointer-events-none"
            >
              <div className="w-16 h-16 rounded-full bg-gold/20 backdrop-blur-sm flex items-center justify-center border-2 border-gold/40">
                <Play className="w-6 h-6 text-gold ml-0.5" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Progress bar (Ken Burns only) */}
        {!hasRealVideo && playState !== "idle" && (
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/10">
            <motion.div
              className="h-full bg-gold"
              style={{ width: `${progress * 100}%` }}
              transition={{ duration: 0.05 }}
            />
          </div>
        )}
      </div>

      {/* Scene info footer */}
      <div className="px-5 py-3 flex items-center justify-between border-t border-navy-lighter/30">
        <button
          onClick={togglePlayPause}
          className="text-xs text-gold hover:text-gold-light transition-colors flex items-center gap-1.5"
        >
          {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          {hasRealVideo
            ? isPlaying ? "Pause Clip" : "Play Clip"
            : playState === "idle"
            ? "Play Storyboard"
            : playState === "finished"
            ? "Replay"
            : isPlaying
            ? "Pause"
            : "Resume"}
        </button>
        <span className="text-[10px] text-muted font-mono flex items-center gap-1.5">
          {hasRealVideo ? (
            <>
              <Video className="w-3 h-3 text-emerald-400/60" />
              Veo motion clip
            </>
          ) : isVideoGenerating ? (
            "Generating motion clip…"
          ) : (
            "Ken Burns storyboard"
          )}
        </span>
      </div>
    </div>
  );
}
