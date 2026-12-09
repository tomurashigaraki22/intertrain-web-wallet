"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { makeQueryClient } from "@/api/query-client";
import { Toaster } from "@/components/ui/toast";
import { VividVoiceProvider } from "@/features/vivid";

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(makeQueryClient);
  return (
    <QueryClientProvider client={queryClient}>
      <VividVoiceProvider>{children}</VividVoiceProvider>
      {/* below the status bar and notch on phones, so a toast never sits under the clock */}
      <Toaster
        position="top-center"
        offset={{ top: 16 }}
        mobileOffset={{ top: "calc(env(safe-area-inset-top) + 10px)", left: 12, right: 12 }}
      />
    </QueryClientProvider>
  );
}
