"use client";

import { useEffect, useState } from "react";
import { Splash } from "@/components/layout/splash";

const LOOP_MS = 4200;

export function SplashLoop() {
  const [run, setRun] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setRun((count) => count + 1), LOOP_MS);
    return () => clearInterval(timer);
  }, []);

  return (
    <main className="grid min-h-dvh place-items-center bg-canvas">
      <Splash key={run} />
      <p className="fixed bottom-stack-lg type-caption text-fg-muted">Replays every 4 s</p>
    </main>
  );
}
