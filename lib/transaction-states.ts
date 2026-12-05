// one label and tone per transaction state; screens pass `status` and never pick the colour themselves
export const TRANSACTION_STATES = {
  draft: { label: "Draft", tone: "neutral" },
  "awaiting-confirmation": { label: "Awaiting confirmation", tone: "brand" },
  processing: { label: "Processing", tone: "processing" },
  completed: { label: "Completed", tone: "success" },
  failed: { label: "Failed", tone: "error" },
  pending: { label: "Pending", tone: "warning" },
  reversed: { label: "Reversed", tone: "info" },
  canceled: { label: "Canceled", tone: "neutral" },
  "under-review": { label: "Under review", tone: "info" },
  disputed: { label: "Disputed", tone: "dispute" },
} as const;

export type TransactionStatus = keyof typeof TRANSACTION_STATES;
