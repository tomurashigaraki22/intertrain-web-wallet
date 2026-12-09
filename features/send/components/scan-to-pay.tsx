"use client";

import { AtSignIcon, CameraOffIcon, XIcon } from "@worldstreet/icons";
import jsQR from "jsqr";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";

type Detector = { detect: (source: HTMLVideoElement) => Promise<{ rawValue: string }[]> };
type DetectorClass = new (options: { formats: string[] }) => Detector;

type Status = "starting" | "scanning" | "denied" | "unsupported" | "wrong-code";

const MAX_MISSES = 120;

function detectorClass() {
  return (window as unknown as { BarcodeDetector?: DetectorClass }).BarcodeDetector ?? null;
}

// Safari has no BarcodeDetector, so read the frame ourselves
function frameReader(): Detector {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d", { willReadFrequently: true });
  return {
    detect: async (source) => {
      const { videoWidth: width, videoHeight: height } = source;
      if (!context || !width || !height) return [];
      canvas.width = width;
      canvas.height = height;
      context.drawImage(source, 0, 0, width, height);
      const code = jsQR(context.getImageData(0, 0, width, height).data, width, height);
      return code ? [{ rawValue: code.data }] : [];
    },
  };
}

// codes from "My codes" read kash:@username or kash:@tag
export function usernameFromCode(raw: string) {
  const match = /^kash:@?([a-z0-9._-]{3,20})$/i.exec(raw.trim());
  return match?.[1]?.toLowerCase() ?? null;
}

// a business owner's QR pairs this phone as their till
export function pairCodeFromCode(raw: string) {
  const match = /\/business\/pair\/\?code=([A-Za-z0-9]{6,20})$/.exec(raw.trim());
  return match?.[1] ?? null;
}

export function ScanToPay({
  onFound,
  onPair,
  onExit,
  onType,
}: {
  onFound: (username: string) => void;
  onPair: (code: string) => void;
  onExit: () => void;
  onType: () => void;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [status, setStatus] = useState<Status>(() =>
    "mediaDevices" in navigator ? "starting" : "unsupported"
  );

  useEffect(() => {
    if (!("mediaDevices" in navigator)) return;
    const Detector = detectorClass();
    let stream: MediaStream | null = null;
    let frame = 0;
    let misses = 0;
    let isStopped = false;
    const detector = Detector ? new Detector({ formats: ["qr_code"] }) : frameReader();

    const look = async () => {
      if (isStopped || !video.current) return;
      try {
        const [code] = await detector.detect(video.current);
        if (code) {
          const username = usernameFromCode(code.rawValue);
          const pairCode = pairCodeFromCode(code.rawValue);
          if (username || pairCode) {
            isStopped = true;
            navigator.vibrate?.(12);
            if (username) onFound(username);
            else if (pairCode) onPair(pairCode);
            return;
          }
          setStatus("wrong-code");
        }
        misses = 0;
      } catch {
        // one unreadable frame is normal; a long run means the detector can't work here
        misses += 1;
        if (misses > MAX_MISSES) {
          isStopped = true;
          setStatus("unsupported");
          return;
        }
      }
      frame = requestAnimationFrame(() => void look());
    };

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "environment" } })
      .then((media) => {
        if (isStopped) return media.getTracks().forEach((track) => track.stop());
        stream = media;
        if (video.current) {
          video.current.srcObject = media;
          void video.current.play();
        }
        setStatus("scanning");
        void look();
      })
      .catch(() => setStatus("denied"));

    return () => {
      isStopped = true;
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, [onFound, onPair]);

  const isLive = status === "scanning" || status === "wrong-code" || status === "starting";

  return (
    <main className="dark fixed inset-x-0 top-0 flex h-dvh flex-col bg-canvas text-fg">
      {isLive && (
        <video
          ref={video}
          muted
          playsInline
          aria-hidden
          className="absolute inset-0 size-full object-cover"
        />
      )}
      <div aria-hidden className="absolute inset-0 bg-canvas/40" />

      <header className="relative flex h-14 items-center justify-between px-3 pt-[env(safe-area-inset-top)]">
        <Button variant="ghost" size="icon" aria-label="Close" onClick={onExit}>
          <XIcon aria-hidden />
        </Button>
        <span className="type-label">Scan to pay</span>
        <span className="size-control-md" />
      </header>

      <div className="relative flex flex-1 flex-col items-center justify-center gap-6 px-8 text-center">
        {isLive ? (
          <>
            <div className="relative size-64">
              {[
                "top-0 left-0 border-t-4 border-l-4 rounded-tl-card",
                "top-0 right-0 border-t-4 border-r-4 rounded-tr-card",
                "bottom-0 left-0 border-b-4 border-l-4 rounded-bl-card",
                "right-0 bottom-0 border-r-4 border-b-4 rounded-br-card",
              ].map((corner) => (
                <span
                  key={corner}
                  aria-hidden
                  className={`absolute size-10 border-brand-solid ${corner}`}
                />
              ))}
            </div>
            <p role="status" className="max-w-xs type-body text-fg">
              {status === "wrong-code"
                ? "That isn't a Kash code. Ask them to open Receive in Kash."
                : status === "starting"
                  ? "Opening the camera…"
                  : "Point at someone's Kash code"}
            </p>
          </>
        ) : (
          <div className="flex flex-col items-center gap-4">
            <span className="grid size-16 place-items-center rounded-pill bg-surface-hover">
              <CameraOffIcon aria-hidden className="size-icon-md" />
            </span>
            <h1 className="type-heading-3">
              {status === "denied" ? "Kash can't use the camera" : "This browser can't scan codes"}
            </h1>
            <p className="max-w-xs type-body-sm text-fg-muted">
              {status === "denied"
                ? "Allow camera access for Kash in your browser settings, or type their username."
                : "Type their username instead. It's just as fast."}
            </p>
          </div>
        )}
      </div>

      <footer className="relative px-6 pb-[max(env(safe-area-inset-bottom),1.5rem)]">
        <Button
          variant="secondary"
          size="xl"
          className="w-full"
          iconStart={<AtSignIcon aria-hidden />}
          onClick={onType}
        >
          Type a username instead
        </Button>
      </footer>
    </main>
  );
}
