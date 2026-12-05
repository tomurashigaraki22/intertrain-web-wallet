"use client";

import { createContext, useContext, type ReactNode } from "react";

export type ApprovalRequest = {
  // what the sheet says is being approved, e.g. "Pay MTN"
  title: string;
  amount: string;
};

export type Approval = { method: "pin" | "passkey"; approvedAt: number };

type Approve = (request: ApprovalRequest) => Promise<Approval | null>;

const ApproveContext = createContext<Approve | null>(null);

// the vault provides this; every payment asks it before money moves, and gets null on cancel
export function ApproveContextProvider({
  value,
  children,
}: {
  value: Approve;
  children: ReactNode;
}) {
  return <ApproveContext.Provider value={value}>{children}</ApproveContext.Provider>;
}

export function useApprove(): Approve {
  const approve = useContext(ApproveContext);
  if (!approve) throw new Error("useApprove needs the vault's approve provider above it.");
  return approve;
}
