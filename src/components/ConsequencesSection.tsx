"use client";

import { useRef } from "react";
import { motion, useInView } from "framer-motion";
import { Scale, Landmark, Cpu, Palette, TrendingUp } from "lucide-react";
import type { Consequences } from "@/types/simulation";

interface ConsequencesSectionProps {
  consequences: Consequences;
}

const categoryConfig: Record<
  keyof Consequences,
  { icon: React.ReactNode; label: string; gradient: string; accent: string }
> = {
  politics: {
    icon: <Landmark className="w-5 h-5" />,
    label: "Politics & Governance",
    gradient: "from-blue-500/10 to-transparent",
    accent: "text-blue-400",
  },
  technology: {
    icon: <Cpu className="w-5 h-5" />,
    label: "Science & Technology",
    gradient: "from-emerald-500/10 to-transparent",
    accent: "text-emerald-400",
  },
  culture: {
    icon: <Palette className="w-5 h-5" />,
    label: "Culture & Society",
    gradient: "from-purple-500/10 to-transparent",
    accent: "text-purple-400",
  },
  economy: {
    icon: <TrendingUp className="w-5 h-5" />,
    label: "Economy & Trade",
    gradient: "from-amber-500/10 to-transparent",
    accent: "text-amber-400",
  },
};

function ConsequenceCard({
  categoryKey,
  items,
  index,
}: {
  categoryKey: keyof Consequences;
  items: string[];
  index: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-40px" });
  const { icon, label, gradient, accent } = categoryConfig[categoryKey];

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 24 }}
      animate={isInView ? { opacity: 1, y: 0 } : {}}
      transition={{ delay: index * 0.1, duration: 0.55, ease: [0.25, 0.46, 0.45, 0.94] }}
      className="card-surface overflow-hidden card-hover"
    >
      {/* Gradient header */}
      <div className={`bg-gradient-to-r ${gradient} px-6 py-4 border-b border-navy-lighter/30`}>
        <h3
          className={`text-base font-semibold font-display flex items-center gap-2.5 tracking-tight ${accent}`}
        >
          {icon} {label}
        </h3>
      </div>

      <div className="p-5">
        <ul className="space-y-3">
          {items.map((item, j) => (
            <motion.li
              key={j}
              initial={{ opacity: 0, x: -10 }}
              animate={isInView ? { opacity: 1, x: 0 } : {}}
              transition={{ delay: index * 0.1 + j * 0.05, duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] }}
              className="text-sm text-foreground/70 flex items-start gap-2.5"
            >
              <span className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${accent} bg-current opacity-40`} />
              <span className="leading-relaxed">{item}</span>
            </motion.li>
          ))}
        </ul>
      </div>
    </motion.div>
  );
}

export default function ConsequencesSection({
  consequences,
}: ConsequencesSectionProps) {
  const categories = Object.keys(categoryConfig) as (keyof Consequences)[];

  return (
    <section id="consequences" className="mb-14">
      <div className="section-divider" />
      <p className="section-label">
        <Scale className="w-3.5 h-3.5" /> Global Impact
      </p>
      <h2 className="font-display text-2xl font-bold text-foreground mb-2 tracking-tight">
        World Consequences
      </h2>
      <p className="text-sm text-muted/60 mb-10">
        How this divergence rippled across politics, technology, culture, and the global economy.
      </p>

      <div className="section-grid-2">
        {categories.map((key, i) => (
          <ConsequenceCard
            key={key}
            categoryKey={key}
            items={consequences[key]}
            index={i}
          />
        ))}
      </div>
    </section>
  );
}
