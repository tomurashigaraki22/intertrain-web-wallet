"use client";

import {
  AnimatePresence,
  animate,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { useEffect, useRef, useState, type RefObject } from "react";
import { DOT_FILL, MARK_CREASE_Y, MARK_DOT, MarkFront, MarkStem } from "@/components/ui/logo-mark";
import { duration, ease } from "@/lib/motion-tokens";

const WORD = "Intertrain";
const OPEN_AT_MS = 1750;
const OPEN_MS = 850;
const REDUCED_HOLD_MS = 700;

type Phase = "intro" | "opening" | "done";

// the fold, then the gold dot opens like a door onto Home; plays once per full page load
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
        const radius = (rect.width * MARK_DOT.size) / 2;
        centerX.set(rect.left + radius);
        centerY.set(rect.top + radius);
        hole.set(radius * 0.6);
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

function Mark({
  reduced,
  isOpening,
  markRef,
}: {
  reduced: boolean;
  isOpening: boolean;
  markRef: RefObject<HTMLDivElement | null>;
}) {
  const fold = useMotionValue(reduced ? 0 : 108);
  const shadow = useTransform(fold, [108, 50, 0], [0, 0.45, 0]);

  useEffect(() => {
    if (reduced) return;
    const controls = animate(fold, 0, {
      type: "spring",
      stiffness: 140,
      damping: 17,
      mass: 1,
      delay: 0.38,
    });
    return () => controls.stop();
  }, [fold, reduced]);

  const crease = `${MARK_CREASE_Y * 100}%`;

  return (
    <div ref={markRef} className="relative aspect-[321/295] w-36 [perspective:800px]">
      <motion.div
        className="absolute inset-0"
        style={{ transformOrigin: "50% 100%" }}
        initial={reduced ? false : { scaleY: 0.2, opacity: 0 }}
        animate={isOpening ? { opacity: 0, y: 10 } : { scaleY: 1, opacity: 1, y: 0 }}
        transition={
          isOpening
            ? { duration: duration.standard, ease: ease.exit }
            : { type: "spring", visualDuration: 0.5, bounce: 0.2 }
        }
      >
        <MarkStem className="absolute inset-0 size-full" />
        <motion.span
          className="absolute block bg-linear-to-b from-black to-transparent"
          style={{ top: crease, height: "22%", opacity: shadow, left: "34%", right: "40%" }}
        />
      </motion.div>

      <motion.div
        className="absolute inset-0 [transform-style:preserve-3d]"
        style={{ rotateX: fold, transformOrigin: `50% ${crease}` }}
        animate={isOpening ? { opacity: 0, y: 10 } : { opacity: 1, y: 0 }}
        transition={{ duration: duration.fast, ease: ease.exit }}
      >
        <MarkFront className="absolute inset-0 size-full [backface-visibility:hidden]" />
      </motion.div>

      <motion.span
        className="absolute block rounded-pill"
        style={{
          backgroundColor: DOT_FILL,
          left: 0,
          top: 0,
          width: `${MARK_DOT.size * 100}%`,
          aspectRatio: "1",
        }}
        initial={reduced ? false : { y: -44, opacity: 0, scaleX: 1, scaleY: 1 }}
        animate={
          isOpening
            ? { opacity: 0 }
            : { y: 0, opacity: 1, scaleX: [1, 1.14, 1], scaleY: [1, 0.8, 1] }
        }
        transition={
          isOpening
            ? { duration: duration.fast, ease: ease.exit }
            : {
                y: { type: "spring", visualDuration: 0.45, bounce: 0.35, delay: 0.85 },
                opacity: { duration: duration.standard, delay: 0.85 },
                scaleX: { duration: 0.3, delay: 1.18 },
                scaleY: { duration: 0.3, delay: 1.18 },
              }
        }
      />
    </div>
  );
}

function Wordmark({ reduced, isOpening }: { reduced: boolean; isOpening: boolean }) {
  return (
    <motion.p
      className="flex font-display text-32 font-semibold tracking-tight text-fg"
      animate={isOpening ? { opacity: 0, y: 8 } : { opacity: 1, y: 0 }}
      transition={{ duration: duration.fast, ease: ease.exit }}
    >
      {WORD.split("").map((letter, index) => (
        <motion.span
          key={index}
          initial={reduced ? false : { opacity: 0, y: 10, filter: "blur(6px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          transition={{ delay: 1.0 + index * 0.045, duration: 0.45, ease: ease.standard }}
        >
          {letter}
        </motion.span>
      ))}
    </motion.p>
  );
}
