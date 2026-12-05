"use client";

import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

// each digit is a column of 0 to 9 that slides to its value, so a changed balance rolls like a counter.
// After Vengeance UI's animated-number, rebuilt on our motion package and tokens.
export function AnimatedNumber({ value, className }: { value: string; className?: string }) {
  const reduced = useReducedMotion() ?? false;
  const chars = value.split("");
  return (
    <span className={cn("inline-flex tabular-nums", className)} aria-label={value}>
      {chars.map((char, index) => {
        // keyed from the right, so adding a digit on the left doesn't re-roll the others
        const key = chars.length - index;
        if (!/\d/.test(char)) {
          return (
            <span key={`s${key}`} aria-hidden>
              {char}
            </span>
          );
        }
        return (
          <span key={`d${key}`} aria-hidden className="relative inline-block h-lh overflow-hidden">
            <motion.span
              className="flex flex-col"
              initial={false}
              animate={{ y: `${-Number(char) * 10}%` }}
              transition={
                reduced
                  ? { duration: 0 }
                  : { type: "spring", stiffness: 140, damping: 20, mass: 0.8 }
              }
            >
              {DIGITS.map((digit) => (
                <span key={digit} className="h-lh">
                  {digit}
                </span>
              ))}
            </motion.span>
          </span>
        );
      })}
    </span>
  );
}
