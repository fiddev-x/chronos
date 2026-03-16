"use client";

import { motion } from "framer-motion";
import { Globe2 } from "lucide-react";

interface WorldSummaryProps {
  title: string;
  premise: string;
  summary: string;
}

export default function WorldSummary({ title, premise, summary }: WorldSummaryProps) {
  return (
    <motion.section
      id="summary"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.8 }}
      className="mb-14"
    >
      {/* Dramatic title card */}
      <div className="relative text-center mb-10 py-4">
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-[600px] h-[250px] bg-gold/[0.04] rounded-full blur-[140px]" />
        </div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="relative z-10"
        >
          <p className="section-label justify-center mb-4">
            <span className="text-gold/40">⟐</span> Simulation Result
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold text-gradient-gold mb-4 leading-tight tracking-tight">
            {title}
          </h1>
          <p className="text-gold/50 italic text-base sm:text-lg max-w-2xl mx-auto leading-relaxed">
            &ldquo;{premise}&rdquo;
          </p>
        </motion.div>
      </div>

      <div className="section-divider" />

      {/* World State summary */}
      <p className="section-label">
        <Globe2 className="w-3.5 h-3.5" /> World State
      </p>
      <div className="card-highlight p-8 corner-accents">
        <p className="text-foreground/85 leading-[1.85] whitespace-pre-line text-[15px]">
          {summary}
        </p>
      </div>
    </motion.section>
  );
}
