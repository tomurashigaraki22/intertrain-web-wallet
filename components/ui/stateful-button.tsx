"use client";

import { AlertCircleIcon, CheckIcon, LoaderCircleIcon } from "@worldstreet/icons";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Button, type ButtonProps } from "./button";

type ActionState = "idle" | "loading" | "success" | "error";

const SURFACE: Record<Exclude<ActionState, "idle">, string> = {
  loading:
    "bg-processing-bg-subtle text-processing-text ring-1 ring-processing-border ring-inset shadow-none hover:bg-processing-bg-subtle",
  success:
    "bg-success-bg-subtle text-success-text ring-1 ring-success-border ring-inset shadow-none hover:bg-success-bg-subtle",
  error:
    "bg-error-bg-subtle text-error-text ring-1 ring-error-border ring-inset shadow-none hover:bg-error-bg-hover",
};

type StatefulButtonProps = Omit<ButtonProps, "isLoading"> & {
  state: ActionState;
  loadingText?: string;
  successText?: string;
  errorText?: string;
};

// for actions whose outcome people need to see: transfers, saves. Press again from error to retry.
export function StatefulButton({
  state,
  children,
  iconStart,
  loadingText = "Processing",
  successText = "Done",
  errorText = "Try again",
  className,
  onClick,
  ...props
}: StatefulButtonProps) {
  const reduced = useReducedMotion() ?? false;
  const content: Record<ActionState, { icon: ReactNode; label: ReactNode }> = {
    idle: { icon: iconStart, label: children },
    loading: {
      icon: <LoaderCircleIcon className="animate-spin motion-reduce:animate-none" />,
      label: loadingText,
    },
    success: { icon: <CheckIcon />, label: successText },
    error: { icon: <AlertCircleIcon />, label: errorText },
  };
  const { icon, label } = content[state];

  return (
    <>
      <Button
        {...props}
        aria-busy={state === "loading" || undefined}
        onClick={state === "loading" || state === "success" ? undefined : onClick}
        className={cn(state !== "idle" && SURFACE[state], className)}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={state}
            layout={!reduced}
            className="inline-flex items-center gap-2 [&_svg]:shrink-0"
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 6, filter: "blur(2px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -6, filter: "blur(2px)" }}
            transition={{ duration: 0.2 }}
          >
            {icon && (
              <span aria-hidden className="inline-flex">
                {icon}
              </span>
            )}
            {label}
          </motion.span>
        </AnimatePresence>
      </Button>
      <span role="status" className="sr-only">
        {state === "loading"
          ? loadingText
          : state === "success"
            ? successText
            : state === "error"
              ? errorText
              : ""}
      </span>
    </>
  );
}
