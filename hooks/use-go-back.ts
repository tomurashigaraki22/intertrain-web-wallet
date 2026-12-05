"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";

// back to the screen the person came from; a link opened cold has nothing behind it, so use the fallback
export function useGoBack(fallback = "/") {
  const router = useRouter();
  return useCallback(() => {
    if (window.history.length > 1) router.back();
    else router.push(fallback);
  }, [router, fallback]);
}
