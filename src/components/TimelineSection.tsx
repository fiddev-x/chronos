"use client";

import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { CalendarClock } from "lucide-react";
import type { TimelineEvent } from "@/types/simulation";

interface TimelineSectionProps {
  events: TimelineEvent[];
}

function TimelineCard({
  event,
  index,
  total,
}: {
  event: TimelineEvent;
  index: number;
  total: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-40px" });
  const isEven = index % 2 === 0;

  return (
    <div ref={ref} className="relative flex items-start gap-0 md:gap-8">
      {/* Left column (even items on desktop) */}
      <div className={`hidden md:block w-[45%] ${isEven ? "" : "order-3"}`}>
        <motion.div
          initial={{ opacity: 0, x: isEven ? -25 : 25 }}
          animate={isInView ? { opacity: 1, x: 0 } : {}}
          transition={{ duration: 0.55, delay: 0.1, ease: [0.25, 0.46, 0.45, 0.94] }}
          className={`${isEven ? "text-right" : "text-left"}`}
        >
          <div
            className={`inline-block card-surface p-5 card-hover ${
              isEven ? "ml-auto" : "mr-auto"
            }`}
          >
            <h3 className="text-[15px] font-semibold text-foreground/90 mb-2 leading-snug">
              {event.event}
            </h3>
            <p className="text-sm text-muted/70 leading-relaxed">{event.impact}</p>
          </div>
        </motion.div>
      </div>

      {/* Center timeline spine */}
      <div className="relative flex flex-col items-center w-10 md:w-[10%] shrink-0">
        {/* Connector line */}
        {index < total - 1 && (
          <div className="absolute top-10 bottom-0 w-[2px] bg-gradient-to-b from-gold/30 to-gold/5 left-1/2 -translate-x-1/2" />
        )}
        {/* Node */}
        <motion.div
          initial={{ scale: 0 }}
          animate={isInView ? { scale: 1 } : {}}
          transition={{ duration: 0.4, type: "spring", stiffness: 300 }}
          className="relative z-10 flex items-center justify-center"
        >
          <div className="w-10 h-10 rounded-full border-2 border-gold/60 bg-background flex items-center justify-center glow-gold">
            <span className="text-[9px] font-mono font-bold text-gold/80 leading-none text-center">
              {event.year.length > 6
                ? event.year.slice(0, 6)
                : event.year}
            </span>
          </div>
        </motion.div>
        {/* Year label below node on mobile */}
        <span className="md:hidden text-[10px] font-mono text-gold/50 mt-1 text-center">
          {event.year}
        </span>
      </div>

      {/* Right column (even items show year, odd items show card on desktop) */}
      <div className={`hidden md:block w-[45%] ${isEven ? "order-3" : ""}`}>
        {isEven ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={isInView ? { opacity: 1 } : {}}
            transition={{ delay: 0.2, duration: 0.5 }}
            className="pt-2"
          >
            <span className="text-xs font-mono px-3 py-1 rounded-full bg-gold/8 text-gold/70 border border-gold/15 tracking-wider">
              {event.year}
            </span>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, x: 25 }}
            animate={isInView ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.55, delay: 0.1, ease: [0.25, 0.46, 0.45, 0.94] }}
          >
            <div className="card-surface p-5 card-hover">
              <h3 className="text-[15px] font-semibold text-foreground/90 mb-2 leading-snug">
                {event.event}
              </h3>
              <p className="text-sm text-muted/70 leading-relaxed">
                {event.impact}
              </p>
            </div>
          </motion.div>
        )}
      </div>

      {/* Mobile card */}
      <div className="md:hidden flex-1">
        <motion.div
          initial={{ opacity: 0, x: 16 }}
          animate={isInView ? { opacity: 1, x: 0 } : {}}
          transition={{ duration: 0.45, delay: 0.1 }}
          className="card-surface p-4 card-hover"
        >
          <h3 className="text-sm font-semibold text-foreground/90 mb-1 leading-snug">
            {event.event}
          </h3>
          <p className="text-xs text-muted/70 leading-relaxed">{event.impact}</p>
        </motion.div>
      </div>
    </div>
  );
}

export default function TimelineSection({ events }: TimelineSectionProps) {
  return (
    <section id="timeline" className="mb-14">
      <div className="section-divider" />
      <p className="section-label">
        <CalendarClock className="w-3.5 h-3.5" /> Alternate Timeline
      </p>
      <h2 className="font-display text-2xl font-bold text-foreground mb-2 tracking-tight">
        Timeline of Events
      </h2>
      <p className="text-sm text-muted/60 mb-10">
        The chain of events that reshaped this alternate world.
      </p>

      <div className="space-y-8 md:space-y-6">
        {events.map((event, i) => (
          <TimelineCard
            key={i}
            event={event}
            index={i}
            total={events.length}
          />
        ))}
      </div>
    </section>
  );
}
