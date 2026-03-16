"use client";

import { motion } from "framer-motion";
import { Play, Pause, SkipForward, RotateCcw } from "lucide-react";
import type { NarrationSequencer } from "@/hooks/useNarrationSequencer";

interface NarrationControlsProps {
  sequencer: NarrationSequencer;
}

export default function NarrationControls({
  sequencer,
}: NarrationControlsProps) {
  const { state, steps, play, pause, skip, restart, currentText } = sequencer;
  const { status, progress, currentStepIndex } = state;

  const isPlaying = status === "playing";
  const isPaused = status === "paused";
  const isFinished = status === "finished";
  const isIdle = status === "idle";

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="card-surface overflow-hidden"
    >
      {/* Narration text display */}
      {(isPlaying || isPaused) && currentText && (
        <div className="px-6 py-4 border-b border-navy-lighter/50 bg-navy/30">
          <div className="flex items-center gap-2 mb-2">
            <motion.div
              className="w-2 h-2 rounded-full bg-gold"
              animate={
                isPlaying
                  ? { opacity: [1, 0.3, 1], scale: [1, 0.8, 1] }
                  : { opacity: 0.5 }
              }
              transition={{ duration: 1.5, repeat: Infinity }}
            />
            <span className="text-[10px] font-semibold uppercase tracking-wider text-gold/70">
              {isPlaying ? "Narrating" : "Paused"}
            </span>
            <span className="text-[10px] text-muted ml-auto font-mono">
              Step {currentStepIndex + 1} / {steps.length}
            </span>
          </div>
          <p className="text-sm text-foreground/80 leading-relaxed line-clamp-3 italic">
            &ldquo;{currentText}&rdquo;
          </p>
        </div>
      )}

      {/* Controls bar */}
      <div className="px-6 py-4 flex items-center gap-3">
        {/* Play / Pause button */}
        {isIdle || isFinished ? (
          <button
            onClick={play}
            className="btn-primary flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm"
          >
            <Play className="w-4 h-4" />
            {isFinished ? "Replay Documentary" : "Play Documentary"}
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              onClick={isPlaying ? pause : play}
              className="flex items-center justify-center w-10 h-10 rounded-xl bg-gold/15 text-gold hover:bg-gold/25 transition-colors border border-gold/20"
              title={isPlaying ? "Pause" : "Resume"}
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
            <button
              onClick={skip}
              className="flex items-center justify-center w-10 h-10 rounded-xl bg-navy-light text-muted hover:text-foreground hover:bg-navy-lighter transition-colors border border-navy-lighter"
              title="Skip to next"
            >
              <SkipForward className="w-4 h-4" />
            </button>
            <button
              onClick={restart}
              className="flex items-center justify-center w-10 h-10 rounded-xl bg-navy-light text-muted hover:text-foreground hover:bg-navy-lighter transition-colors border border-navy-lighter"
              title="Restart"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Progress bar */}
        {!isIdle && (
          <div className="flex-1 flex items-center gap-3 ml-2">
            <div className="flex-1 h-1.5 rounded-full bg-navy-lighter overflow-hidden">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-gold to-gold-light"
                initial={{ width: 0 }}
                animate={{ width: `${progress * 100}%` }}
                transition={{ duration: 0.4, ease: "easeOut" }}
              />
            </div>
            <span className="text-[11px] font-mono text-muted shrink-0 w-10 text-right">
              {Math.round(progress * 100)}%
            </span>
          </div>
        )}
      </div>

      {/* Step indicators (collapsed by default, shown during playback) */}
      {(isPlaying || isPaused) && steps.length > 0 && (
        <div className="px-6 pb-4">
          <div className="flex gap-[3px] overflow-hidden rounded-full">
            {steps.map((step, i) => (
              <button
                key={step.id}
                onClick={() => sequencer.jumpTo(i)}
                className={`h-1 flex-1 rounded-full transition-colors duration-300 ${
                  i <= currentStepIndex
                    ? i === currentStepIndex
                      ? "bg-gold"
                      : "bg-gold/40"
                    : "bg-navy-lighter"
                }`}
                title={`${step.kind}: ${step.narrationText.slice(0, 60)}…`}
              />
            ))}
          </div>
        </div>
      )}

      {/* Speech unavailable notice */}
      {!sequencer.speechSupported && !isIdle && (
        <div className="px-6 pb-3">
          <p className="text-[10px] text-muted/60 italic">
            Voice narration unavailable — showing animated text playback
          </p>
        </div>
      )}

      {sequencer.ttsIssue && !isIdle && (
        <div className="px-6 pb-3">
          <div className="rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-2">
            <p className="text-[11px] text-amber-200 font-medium">
              {sequencer.ttsIssue.title}
            </p>
            <p className="text-[10px] text-amber-100/80 mt-1 leading-relaxed">
              {sequencer.ttsIssue.message}
            </p>
            <p className="text-[10px] text-amber-100/60 mt-1 leading-relaxed">
              {sequencer.ttsIssue.actions.slice(0, 2).join(" ")}
            </p>
          </div>
        </div>
      )}

      {/* Voice engine indicator */}
      {sequencer.speechSupported && !isIdle && (
        <div className="px-6 pb-3 flex items-center gap-2">
          <div
            className={`w-1.5 h-1.5 rounded-full ${
              sequencer.activeVoiceEngine === "tts"
                ? "bg-emerald-400"
                : sequencer.activeVoiceEngine === "browser"
                ? "bg-blue-400"
                : "bg-gray-400"
            }`}
          />
          <p className="text-[10px] text-muted/50 font-mono">
            {sequencer.activeVoiceEngine === "tts"
              ? "Google Cloud TTS"
              : sequencer.activeVoiceEngine === "browser"
              ? "Browser Speech"
              : "Text Display"}
          </p>
        </div>
      )}
    </motion.div>
  );
}
