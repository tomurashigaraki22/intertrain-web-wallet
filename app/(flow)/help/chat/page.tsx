"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { useAccount } from "@/features/account";
import { ChatScreen } from "@/features/support";
import { useGoBack } from "@/hooks/use-go-back";

// Report a scam opens the chat with the first line already written
const OPENERS: Record<string, string> = { scam: "I think I'm being scammed." };

function Chat() {
  const goBack = useGoBack("/help/");
  const about = useSearchParams().get("about") ?? "";
  const { data: account } = useAccount();
  return (
    <ChatScreen
      firstName={account?.firstName ?? ""}
      initialDraft={OPENERS[about] ?? ""}
      onBack={goBack}
    />
  );
}

export default function SupportChatPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-canvas" />}>
      <Chat />
    </Suspense>
  );
}
