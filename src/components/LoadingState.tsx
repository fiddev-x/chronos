"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Zap, Search, Hourglass, Globe2, Cog, Drama, Film, MapPin, Sparkles } from "lucide-react";

const simulationSteps = [
  { message: "Initializing CHRONOS engine…", icon: Zap },
  { message: "Analyzing divergence point…", icon: Search },
  { message: "Reconstructing alternate timeline…", icon: Hourglass },
  { message: "Simulating geopolitical evolution…", icon: Globe2 },
  { message: "Modeling technological trajectories…", icon: Cog },
  { message: "Calculating cultural transformations…", icon: Drama },
  { message: "Rendering historical scene frames…", icon: Film },
  { message: "Mapping regional consequences…", icon: MapPin },
  { message: "Assembling alternate world state…", icon: Sparkles },
];

export default function LoadingState() {
  const [currentStep, setCurrentStep] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const stepInterval = setInterval(() => {
      setCurrentStep((prev) =>
        prev < simulationSteps.length - 1 ? prev + 1 : prev
      );
    }, 2800);

    const progressInterval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 95) return prev;
        const increment = Math.random() * 3 + 0.5;
        return Math.min(prev + increment, 95);
      });
    }, 300);

    return () => {
      clearInterval(stepInterval);
      clearInterval(progressInterval);
    };
  }, []);

  return (
    <div className="flex flex-col items-center justify-center py-20 gap-10">
      {/* Animated orb */}
      <div className="relative w-32 h-32">
        {/* Outer pulse rings */}
        <motion.div
          className="absolute inset-0 rounded-full border border-gold/20"
          animate={{ scale: [1, 1.6, 1.6], opacity: [0.4, 0, 0] }}
          transition={{ duration: 3, repeat: Infinity }}
        />
        <motion.div
          className="absolute inset-0 rounded-full border border-gold/20"
          animate={{ scale: [1, 1.6, 1.6], opacity: [0.4, 0, 0] }}
          transition={{ duration: 3, repeat: Infinity, delay: 1 }}
        />
        <motion.div
          className="absolute inset-0 rounded-full border border-gold/20"
          animate={{ scale: [1, 1.6, 1.6], opacity: [0.4, 0, 0] }}
          transition={{ duration: 3, repeat: Infinity, delay: 2 }}
        />

        {/* Rotating rings */}
        <motion.div
          className="absolute inset-2 rounded-full border-2 border-transparent border-t-gold/60 border-r-gold/30"
          animate={{ rotate: 360 }}
          transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
        />
        <motion.div
          className="absolute inset-5 rounded-full border-2 border-transparent border-b-gold/50 border-l-gold/20"
          animate={{ rotate: -360 }}
          transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
        />
        <motion.div
          className="absolute inset-8 rounded-full border border-transparent border-t-gold/40"
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
        />

        {/* Center orb */}
        <div className="absolute inset-0 flex items-center justify-center">
          <motion.div
            className="w-12 h-12 rounded-full bg-gradient-to-br from-gold/30 to-gold-dark/20 backdrop-blur-sm flex items-center justify-center"
            animate={{
              boxShadow: [
                "0 0 20px rgba(212,168,67,0.2)",
                "0 0 40px rgba(212,168,67,0.4)",
                "0 0 20px rgba(212,168,67,0.2)",
              ],
            }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <AnimatePresence mode="wait">
              <motion.span
                key={currentStep}
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0, opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="text-gold"
              >
                {(() => { const Icon = simulationSteps[currentStep].icon; return <Icon className="w-5 h-5" />; })()}
              </motion.span>
            </AnimatePresence>
          </motion.div>
        </div>
      </div>

      {/* Status text */}
      <div className="text-center space-y-4 w-full max-w-md">
        <AnimatePresence mode="wait">
          <motion.p
            key={currentStep}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.4 }}
            className="text-base font-medium font-display text-gradient-gold"
          >
            {simulationSteps[currentStep].message}
          </motion.p>
        </AnimatePresence>

        {/* Progress bar */}
        <div className="w-full h-1 bg-navy-lighter rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-gold-dark via-gold to-gold-light rounded-full"
            initial={{ width: "0%" }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.3, ease: "easeOut" }}
          />
        </div>

        <p className="text-xs text-muted font-mono">
          CHRONOS SIMULATION ENGINE &middot;{" "}
          {Math.round(progress)}% complete
        </p>
      </div>

      {/* Cinematic skeleton */}
      <div className="w-full max-w-2xl space-y-4 mt-2">
        {[0, 1, 2, 3].map((i) => (
          <motion.div
            key={i}
            className="rounded-xl overflow-hidden"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.15, duration: 0.5 }}
          >
            <div className="relative">
              <motion.div
                className={`${i === 0 ? "h-24" : "h-16"} rounded-xl bg-gradient-to-r from-surface-light/30 via-navy-lighter/30 to-surface-light/30`}
                animate={{
                  backgroundPosition: ["0% 0%", "200% 0%"],
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  ease: "linear",
                  delay: i * 0.2,
                }}
                style={{ backgroundSize: "200% 100%" }}
              />
            </div>
          </motion.div>
        ))}
      </div>

      {/* Step indicators */}
      <div className="flex gap-1.5 mt-2">
        {simulationSteps.map((_, i) => (
          <motion.div
            key={i}
            className={`w-1.5 h-1.5 rounded-full transition-colors duration-300 ${
              i <= currentStep ? "bg-gold" : "bg-navy-lighter"
            }`}
            animate={i === currentStep ? { scale: [1, 1.4, 1] } : {}}
            transition={{ duration: 0.6, repeat: Infinity }}
          />
        ))}
      </div>
    </div>
  );
}
