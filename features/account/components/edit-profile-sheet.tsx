"use client";

import { CheckIcon, LockIcon, ShuffleIcon } from "@worldstreet/icons";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { StatefulButton } from "@/components/ui/stateful-button";
import { toast } from "@/components/ui/toast";
import { UserAvatar } from "@/components/ui/user-avatar";
import { cn } from "@/lib/utils";
import { profileUpdateSchema, type Account } from "../api/schema";
import { useUpdateProfile } from "../hooks/use-account";

const FACES = 8;

// eight faces per round; shuffle moves to the next eight, all still made from the username
function facesFor(username: string, round: number) {
  return Array.from({ length: FACES }, (_, index) =>
    round === 0 && index === 0 ? username : `${username}~${round * FACES + index}`
  );
}

export function EditProfileSheet({
  account,
  isOpen,
  onOpenChange,
}: {
  account: Account;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}) {
  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="max-h-[92dvh] overflow-y-auto overscroll-contain rounded-t-dialog px-6 pt-6 pb-[max(env(safe-area-inset-bottom),1.5rem)]"
      >
        <SheetHeader className="p-0 text-left">
          <SheetTitle className="type-heading-3">Edit profile</SheetTitle>
          <SheetDescription className="type-body-sm text-fg-muted">
            This is what people see when they send you money.
          </SheetDescription>
        </SheetHeader>
        {isOpen && <ProfileForm account={account} onDone={() => onOpenChange(false)} />}
      </SheetContent>
    </Sheet>
  );
}

function ProfileForm({ account, onDone }: { account: Account; onDone: () => void }) {
  const update = useUpdateProfile();
  const [firstName, setFirstName] = useState(account.firstName);
  const [lastName, setLastName] = useState(account.lastName);
  const [avatarSeed, setAvatarSeed] = useState(account.avatarSeed);
  const [round, setRound] = useState(0);
  const [errors, setErrors] = useState<{ firstName?: string; lastName?: string }>({});
  const faces = facesFor(account.username, round);
  const isUnchanged =
    firstName.trim() === account.firstName &&
    lastName.trim() === account.lastName &&
    avatarSeed === account.avatarSeed;

  const save = () => {
    const parsed = profileUpdateSchema.safeParse({ firstName, lastName, avatarSeed });
    if (!parsed.success) {
      const fields = parsed.error.flatten().fieldErrors;
      setErrors({ firstName: fields.firstName?.[0], lastName: fields.lastName?.[0] });
      return;
    }
    if (isUnchanged) return onDone();
    update.mutate(parsed.data, {
      onSuccess: () =>
        setTimeout(() => {
          toast.success("Profile updated");
          onDone();
        }, 600),
    });
  };

  return (
    <form
      className="mt-6 flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      <fieldset className="flex flex-col gap-4">
        <div className="flex items-center gap-4">
          <UserAvatar seed={avatarSeed} className="size-20" />
          <div className="flex flex-col gap-1">
            <legend className="type-label">Your avatar</legend>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="w-fit"
              iconStart={<ShuffleIcon aria-hidden />}
              onClick={() => setRound((count) => count + 1)}
            >
              More faces
            </Button>
          </div>
        </div>
        <div className="grid grid-cols-4 gap-3">
          {faces.map((seed, index) => {
            const isChosen = seed === avatarSeed;
            return (
              <button
                key={seed}
                type="button"
                aria-label={`Face ${index + 1}`}
                aria-pressed={isChosen}
                onClick={() => setAvatarSeed(seed)}
                className={cn(
                  "press relative grid aspect-square cursor-pointer place-items-center rounded-pill transition-[scale,box-shadow]",
                  isChosen
                    ? "ring-2 ring-brand-solid ring-offset-2 ring-offset-surface-elevated"
                    : "hover:ring-2 hover:ring-line hover:ring-offset-2 hover:ring-offset-surface-elevated"
                )}
              >
                <UserAvatar seed={seed} className="size-full" />
                {isChosen && (
                  <span className="absolute -right-0.5 -bottom-0.5 grid size-5 place-items-center rounded-pill bg-brand-solid text-brand-on-solid ring-2 ring-surface-elevated">
                    <CheckIcon aria-hidden className="size-glyph-xs" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-2">
          <span className="type-label text-fg-secondary">First name</span>
          <Input
            name="given-name"
            autoComplete="given-name"
            placeholder="Adaeze"
            value={firstName}
            onChange={(event) => {
              setFirstName(event.target.value);
              setErrors((current) => ({ ...current, firstName: undefined }));
            }}
            aria-invalid={errors.firstName ? true : undefined}
            className="h-control-lg"
          />
          {errors.firstName && (
            <span className="type-body-sm text-error-text">{errors.firstName}</span>
          )}
        </label>
        <label className="flex flex-col gap-2">
          <span className="type-label text-fg-secondary">
            Last name <span className="font-normal text-fg-muted">(optional)</span>
          </span>
          <Input
            name="family-name"
            autoComplete="family-name"
            placeholder="Okafor"
            value={lastName}
            onChange={(event) => {
              setLastName(event.target.value);
              setErrors((current) => ({ ...current, lastName: undefined }));
            }}
            aria-invalid={errors.lastName ? true : undefined}
            className="h-control-lg"
          />
          {errors.lastName && (
            <span className="type-body-sm text-error-text">{errors.lastName}</span>
          )}
        </label>
      </div>

      <div className="flex flex-col gap-2">
        <span className="type-label text-fg-secondary">Username</span>
        <div className="flex h-control-lg items-center gap-2 rounded-control bg-surface-default px-control-x text-fg-muted">
          <span className="flex-1 truncate">@{account.username}</span>
          <LockIcon aria-hidden className="size-glyph-sm" />
        </div>
        <span className="type-caption text-fg-muted">
          Usernames can&apos;t change, so people always know it&apos;s you.
        </span>
      </div>

      <StatefulButton
        type="submit"
        size="xl"
        className="w-full"
        state={
          update.isPending
            ? "loading"
            : update.isSuccess
              ? "success"
              : update.isError
                ? "error"
                : "idle"
        }
        loadingText="Saving"
        successText="Saved"
        iconStart={<CheckIcon aria-hidden />}
      >
        Save changes
      </StatefulButton>
      {update.isError && (
        <p role="alert" className="-mt-3 text-center type-body-sm text-error-text">
          {update.error.message}
        </p>
      )}
    </form>
  );
}
