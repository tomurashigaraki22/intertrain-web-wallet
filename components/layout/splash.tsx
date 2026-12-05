"use client";

import {
  AnimatePresence,
  animate,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import { useEffect, useRef, useState, type RefObject } from "react";
import { KASH_MARK_PATHS } from "@/components/ui/kash-mark";
import { duration, ease } from "@/lib/motion-tokens";

const WORD = "Kash";
const OPEN_AT_MS = 2300;
const OPEN_MS = 850;
const REDUCED_HOLD_MS = 700;

type Phase = "intro" | "opening" | "done";

// the mark draws itself, then Home opens through the star at its centre; plays once per full page load
export function Splash() {
  const reduced = useReducedMotion() ?? false;
  const [phase, setPhase] = useState<Phase>("intro");
  const markRef = useRef<HTMLDivElement>(null);
  const hole = useMotionValue(0);
  const centerX = useMotionValue(50);
  const centerY = useMotionValue(50);
  const mask = useMotionTemplate`radial-gradient(circle at ${centerX}px ${centerY}px, transparent ${hole}px, black ${hole}px)`;

  useEffect(() => {
    if (reduced) {
      const timer = setTimeout(() => setPhase("done"), REDUCED_HOLD_MS);
      return () => clearTimeout(timer);
    }
    const timer = setTimeout(() => {
      const rect = markRef.current?.getBoundingClientRect();
      if (rect) {
        centerX.set(rect.left + rect.width / 2);
        centerY.set(rect.top + rect.height / 2);
        hole.set(rect.width * 0.12);
      }
      setPhase("opening");
      const reach = Math.hypot(window.innerWidth, window.innerHeight);
      animate(hole, reach, { duration: OPEN_MS / 1000, ease: ease.inOut }).then(() =>
        setPhase("done")
      );
    }, OPEN_AT_MS);
    return () => clearTimeout(timer);
  }, [reduced, hole, centerX, centerY]);

  return (
    <AnimatePresence>
      {phase !== "done" && (
        <motion.div
          key="splash"
          aria-hidden
          className="fixed inset-0 z-overlay grid place-items-center bg-canvas"
          style={phase === "opening" ? { maskImage: mask, WebkitMaskImage: mask } : undefined}
          exit={{ opacity: 0 }}
          transition={{ duration: reduced ? duration.standard : 0 }}
        >
          <motion.div
            className="flex flex-col items-center gap-6"
            initial={reduced ? false : { scale: 0.8 }}
            animate={{ scale: 1 }}
            transition={{ duration: 1.5, ease: ease.standard }}
          >
            <Mark reduced={reduced} isOpening={phase === "opening"} markRef={markRef} />
            <Wordmark reduced={reduced} isOpening={phase === "opening"} />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

const DRAW_S = 0.9;
const STAGGER_S = 0.05;
const FILL_AT_S = 0.25 + DRAW_S + 0.2;

// each shape of the mark traces its outline, then the fill floods in
function Mark({
  reduced,
  isOpening,
  markRef,
}: {
  reduced: boolean;
  isOpening: boolean;
  markRef: RefObject<HTMLDivElement | null>;
}) {
  return (
    <motion.div
      ref={markRef}
      className="size-28 text-fg"
      animate={isOpening ? { opacity: 0, scale: 0.92 } : { opacity: 1, scale: 1 }}
      transition={{ duration: duration.fast, ease: ease.exit }}
    >
      <svg viewBox="0 0 64 64" className="size-full overflow-visible">
        {KASH_MARK_PATHS.map((d, index) => (
          <motion.path
            key={d}
            d={d}
            fill="currentColor"
            stroke="currentColor"
            strokeWidth={0.6}
            strokeLinejoin="round"
            initial={reduced ? false : { pathLength: 0, fillOpacity: 0, strokeOpacity: 1 }}
            animate={{ pathLength: 1, fillOpacity: 1, strokeOpacity: 0 }}
            transition={{
              pathLength: { duration: DRAW_S, ease: ease.inOut, delay: 0.25 + index * STAGGER_S },
              fillOpacity: { duration: 0.45, ease: ease.standard, delay: FILL_AT_S },
              strokeOpacity: { duration: 0.3, delay: FILL_AT_S + 0.3 },
            }}
          />
        ))}
      </svg>
    </motion.div>
  );
}

function Wordmark({ reduced, isOpening }: { reduced: boolean; isOpening: boolean }) {
  return (
    <motion.p
      className="flex font-display text-40 font-semibold tracking-tight text-fg"
      animate={isOpening ? { opacity: 0, y: 8 } : { opacity: 1, y: 0 }}
      transition={{ duration: duration.fast, ease: ease.exit }}
    >
      {WORD.split("").map((letter, index) => (
        <motion.span
          key={index}
          initial={reduced ? false : { opacity: 0, y: 10, filter: "blur(6px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ delay: 1.45 + index * 0.07, duration: 0.45, ease: ease.standard }}
        >
          {letter}
        </motion.span>
      ))}
    </motion.p>
  );
}
