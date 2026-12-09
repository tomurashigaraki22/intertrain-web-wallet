import type { Activity } from "../api/schema";
import { didMove } from "./amount";

type StepState = "done" | "current" | "failed" | "next";
export type TimelineStep = { label: string; detail?: string; state: StepState };

const STEP_END: Record<Activity["status"], string> = {
  success: "Completed",
  pending: "Completed",
  failed: "Failed",
  canceled: "Canceled",
};

const MIDDLE: Record<Activity["status"], string> = {
  success: "Settled",
  pending: "Pending",
  failed: "Processed",
  canceled: "Processed",
};

// three steps every payment goes through; the last one says how it ended
export function timelineSteps(item: Activity, startedAt: string): TimelineStep[] {
  const isP2p = item.kind === "p2p";
  const pending = item.status === "pending";
  return [
    { label: "Started", detail: startedAt, state: "done" },
    isP2p
      ? {
          label: "In escrow",
          detail: pending
            ? "Waiting for the buyer to pay you"
            : "Kash held safely while the trade ran",
          state: pending ? "current" : "done",
        }
      : { label: MIDDLE[item.status], state: pending ? "current" : "done" },
    {
      label: STEP_END[item.status],
      detail:
        item.status === "failed"
          ? "Nothing left your balance"
          : item.status === "canceled"
            ? isP2p
              ? "Your Kash came back from escrow"
              : "Nothing left your balance"
            : pending
              ? isP2p
                ? "You release the Kash once the naira lands"
                : "Most finish within 10 minutes"
              : isP2p
                ? "Kash released, trade done"
                : "Delivered",
      state: !didMove(item) ? "failed" : pending ? "next" : "done",
    },
  ];
}
