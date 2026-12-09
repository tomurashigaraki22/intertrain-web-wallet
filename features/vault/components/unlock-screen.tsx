"use client";

import { FaceIdIcon, KeyIcon, LockIcon } from "@worldstreet/icons";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { GroupLogo } from "@/components/ui/group-logo";
import { KashMark } from "@/components/ui/kash-mark";
import { PinPad } from "@/components/ui/pin-pad";
import { UserAvatar } from "@/components/ui/user-avatar";
import { ease } from "@/lib/motion-tokens";
import { useUnlockWithPasskey, useUnlockWithPin, useVault } from "../hooks/use-vault";
import { Engraving } from "@/components/patterns/engraving";

type Method = "choose" | "pin";

function greeting(hour: number) {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

// with a passkey the person picks passkey or PIN; without one, the keypad is the only way in
export function UnlockScreen({
  onUnlocked,
  onForgot,
}: {
  onUnlocked: () => void;
  onForgot: () => void;
}) {
  const { data: vault } = useVault();
  const passkey = useUnlockWithPasskey();
  const pin = useUnlockWithPin();
  const reduced = useReducedMotion() ?? false;
  const [value, setValue] = useState("");
  const [chosen, setChosen] = useState<Method>("choose");
  const [hour] = useState(() => new Date().getHours());
  const method: Method = vault?.hasPasskey ? chosen : "pin";
  const username = vault?.username ?? "";
  const name = vault?.firstName ? `, ${vault.firstName}` : "";

  const startPasskey = () => {
    if (!passkey.isPending) passkey.mutate(undefined, { onSuccess: onUnlocked });
  };

  const onChange = (next: string) => {
    pin.reset();
    setValue(next);
    if (next.length === 4) {
      pin.mutate(next, { onSuccess: onUnlocked, onError: () => setValue("") });
    }
  };

  const swap = {
    initial: reduced ? { opacity: 0 } : { opacity: 0, y: 16 },
    animate: { opacity: 1, y: 0 },
    exit: reduced ? { opacity: 0 } : { opacity: 0, y: -12 },
    transition: { duration: 0.3, ease: ease.standard },
  };

  return (
    <main className="dark onboarding-surface fixed inset-x-0 top-0 h-dvh overflow-y-auto text-fg">
      <Engraving />
      <div className="relative mx-auto flex min-h-full w-full max-w-phone flex-col px-6 pt-[max(env(safe-area-inset-top),1rem)] pb-[max(env(safe-area-inset-bottom),1.25rem)]">
        <header className="flex h-12 items-center gap-2 text-fg-secondary tiny:hidden">
          <KashMark className="size-6" />
          <span className="type-label">Kash</span>
          <GroupLogo className="ml-auto h-6" />
        </header>

        <div className="flex flex-col items-center gap-4 pt-6 text-center short:gap-2 short:pt-2">
          <span className="rounded-pill bg-surface-hover/60 p-1.5 ring-1 ring-line-subtle">
            {username && (
              <UserAvatar
                seed={vault?.avatarSeed ?? username}
                className={method === "pin" ? "size-16 short:size-12" : "size-20 short:size-14"}
              />
            )}
          </span>
          <div className="flex flex-col items-center gap-2">
            <h1 className="type-heading-1 text-balance short:type-heading-3">
              {greeting(hour)}
              {name}
            </h1>
            <Badge variant="subtle" size="sm" icon={<LockIcon aria-hidden />}>
              @{username} · Locked
            </Badge>
          </div>
        </div>

        <AnimatePresence mode="wait" initial={false}>
          {method === "choose" ? (
            <motion.div key="choose" className="flex flex-1 flex-col" {...swap}>
              <div className="flex flex-1 flex-col items-center justify-center gap-5 py-10 short:gap-3 short:py-4">
                <button
                  type="button"
                  onClick={startPasskey}
                  aria-busy={passkey.isPending || undefined}
                  aria-describedby="passkey-hint"
                  className="group relative grid size-28 cursor-pointer place-items-center rounded-pill short:size-20"
                >
                  {!reduced &&
                    [0, 1].map((ring) => (
                      <motion.span
                        key={ring}
                        aria-hidden
                        className="absolute inset-0 rounded-pill ring-1 ring-fg/25"
                        animate={{ scale: [1, 1.5], opacity: [0.6, 0] }}
                        transition={{
                          duration: 2.4,
                          repeat: Infinity,
                          delay: ring * 1.2,
                          ease: "easeOut",
                        }}
                      />
                    ))}
                  <span className="glass-button grid size-full place-items-center rounded-pill transition-[scale] group-active:scale-97">
                    <FaceIdIcon
                      aria-hidden
                      className={
                        passkey.isPending
                          ? "size-icon-xl text-brand-solid motion-safe:animate-pulse"
                          : "size-icon-xl text-brand-solid"
                      }
                    />
                  </span>
                  <span className="sr-only">Unlock with passkey</span>
                </button>
                <div id="passkey-hint" className="flex flex-col items-center gap-1">
                  <p className="type-label text-fg">
                    {passkey.isPending ? "Waiting for your phone…" : "Tap to unlock"}
                  </p>
                  <p className="type-caption text-fg-muted">Face ID, fingerprint or screen lock</p>
                </div>
                {passkey.isError && (
                  <p role="alert" className="max-w-xs text-center type-body-sm text-error-text">
                    {passkey.error.message}
                  </p>
                )}
              </div>

              <div className="flex flex-col items-center gap-1">
                <Button
                  variant="secondary"
                  size="xl"
                  className="w-full ring-fg/25 hover:ring-fg/40"
                  iconStart={<LockIcon aria-hidden />}
                  onClick={() => {
                    passkey.reset();
                    setChosen("pin");
                  }}
                >
                  Use PIN instead
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-fg-muted"
                  iconStart={<KeyIcon aria-hidden />}
                  onClick={onForgot}
                >
                  Can&apos;t get in? Use recovery phrase
                </Button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="pin"
              className="flex flex-1 flex-col items-center justify-end gap-4 pt-8 short:gap-2 short:pt-3"
              {...swap}
            >
              <p className="type-body-sm text-fg-muted">Enter your 4-digit PIN</p>
              <PinPad
                value={value}
                onChange={onChange}
                label="PIN"
                isBusy={pin.isPending || passkey.isPending}
                error={
                  pin.isError ? pin.error.message : passkey.isError ? passkey.error.message : null
                }
                extraKey={
                  vault?.hasPasskey ? (
                    <button
                      type="button"
                      aria-label="Unlock with passkey"
                      onClick={startPasskey}
                      className="press grid size-16 cursor-pointer place-items-center rounded-pill text-brand-solid transition-[background-color,scale] hover:bg-surface-hover"
                    >
                      <FaceIdIcon aria-hidden className="size-icon-lg" />
                    </button>
                  ) : null
                }
              />
              {!vault?.hasPasskey && (
                <p className="flex items-center gap-2 rounded-pill bg-surface-hover/60 px-3 py-1.5 type-caption text-fg-secondary tiny:hidden">
                  <FaceIdIcon aria-hidden className="size-glyph-sm text-brand-solid" />
                  Passkey is off. Turn it on in Security after you unlock.
                </p>
              )}
              <Button
                variant="ghost"
                size="sm"
                className="text-fg-muted"
                iconStart={<KeyIcon aria-hidden />}
                onClick={onForgot}
              >
                Forgot your PIN?
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  );
}
