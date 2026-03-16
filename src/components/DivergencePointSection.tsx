"use client";

import { motion } from "framer-motion";
import { Zap } from "lucide-react";
import type { DivergencePoint } from "@/types/simulation";

interface DivergencePointSectionProps {
  divergence: DivergencePoint;
}

export default function DivergencePointSection({
  divergence,
}: DivergencePointSectionProps) {
  return (
    <section id="divergence" className="mb-14">
      <p className="section-label">
        <Zap className="w-3.5 h-3.5" /> Point of Divergence
      </p>

      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.7 }}
        className="relative card-highlight p-8 overflow-hidden corner-accents"
      >
        {/* Decorative glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[500px] h-[200px] bg-gold/[0.04] rounded-full blur-[120px] pointer-events-none" />

        <div className="relative z-10">
          {/* Year badge */}
          <div className="flex items-center gap-3 mb-5">
            <span className="text-sm font-mono px-4 py-1.5 rounded-full bg-gold/10 text-gold border border-gold/20 glow-gold font-semibold tracking-wider">
              {divergence.year}
            </span>
            <div className="flex-1 h-px bg-gradient-to-r from-gold/15 to-transparent" />
          </div>

          <h3 className="font-display text-2xl font-bold text-gradient-gold mb-3 tracking-tight">
            {divergence.title}
          </h3>

          <p className="text-foreground/85 leading-relaxed mb-8 text-[15px]">
            {divergence.description}
          </p>

          {/* Real vs. Alternate comparison */}
          <div className="section-grid-2">
            {/* Real History */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3, duration: 0.5 }}
              className="rounded-xl border border-navy-lighter/50 bg-navy/30 p-5"
            >
              <div className="flex items-center gap-2 mb-3">
                <div className="w-2 h-2 rounded-full bg-muted/40" />
                <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-muted/70">
                  What Actually Happened
                </span>
              </div>
              <p className="text-sm text-foreground/55 leading-relaxed">
                {divergence.realHistory}
              </p>
            </motion.div>

            {/* Alternate History */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4, duration: 0.5 }}
              className="rounded-xl border border-gold/15 bg-gold/[0.04] p-5"
            >
              <div className="flex items-center gap-2 mb-3">
                <div className="w-2 h-2 rounded-full bg-gold/70" />
                <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold/70">
                  In This Timeline
                </span>
              </div>
              <p className="text-sm text-foreground/85 leading-relaxed">
                {divergence.alternateHistory}
              </p>
            </motion.div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
