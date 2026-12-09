"use client";

import { CopyIcon, PlusIcon, ShareIcon, TrashIcon } from "@worldstreet/icons";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { QrCode } from "@/components/ui/qr-code";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import type { Tag } from "../api/schema";
import { useAddTag, useRemoveTag, useTags } from "../hooks/use-send";

function copy(tag: Tag) {
  navigator.clipboard
    .writeText(`@${tag.tag}`)
    .then(() => toast.success("Tag copied"))
    .catch(() => toast.error("Couldn't copy. Press and hold to select it instead."));
}

function share(tag: Tag) {
  if (!navigator.share) return copy(tag);
  navigator
    .share({ title: tag.label, text: `Pay ${tag.label} on Kash: @${tag.tag}` })
    .catch((reason: unknown) => {
      if (reason instanceof DOMException && reason.name === "AbortError") return;
      copy(tag);
    });
}

// extra names a church or business is paid by, each with its own code
export function MyTags() {
  const tags = useTags();
  const [isAdding, setIsAdding] = useState(false);

  return (
    <section aria-label="Your church codes" className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="type-heading-4">Your church codes</h2>
        {!isAdding && (
          <Button
            variant="secondary"
            size="sm"
            iconStart={<PlusIcon aria-hidden />}
            onClick={() => setIsAdding(true)}
          >
            New tag
          </Button>
        )}
      </div>
      {isAdding && <AddTag onDone={() => setIsAdding(false)} />}
      {tags.isPending && <Skeleton className="h-24 w-full rounded-dialog" />}
      {tags.isError && (
        <div className="flex flex-col items-center gap-2 rounded-dialog bg-surface-default px-5 py-6 text-center">
          <p className="type-body-sm text-fg-muted">{tags.error.message}</p>
          <Button variant="secondary" size="sm" onClick={() => void tags.refetch()}>
            Try again
          </Button>
        </div>
      )}
      {tags.isSuccess && tags.data.length === 0 && !isAdding && (
        <p className="rounded-dialog bg-surface-default px-5 py-6 text-center type-body-sm text-fg-muted">
          Give your church or business its own tag, like @grace-church. People scan it or type it to
          pay you.
        </p>
      )}
      {tags.data?.map((tag) => (
        <TagCard key={tag.tag} tag={tag} />
      ))}
    </section>
  );
}

function TagCard({ tag }: { tag: Tag }) {
  const remove = useRemoveTag();
  return (
    <div className="flex flex-col items-center gap-4 rounded-dialog bg-surface-default px-5 pt-5 pb-4">
      <div className="flex flex-col items-center gap-1">
        <p className="type-heading-4">{tag.label}</p>
        <p className="type-body-sm text-fg-muted">@{tag.tag}</p>
      </div>
      <QrCode value={`kash:@${tag.tag}`} label={`Kash code for @${tag.tag}`} />
      <div className="grid w-full grid-cols-3 gap-2">
        <Button variant="secondary" iconStart={<CopyIcon aria-hidden />} onClick={() => copy(tag)}>
          Copy
        </Button>
        <Button
          variant="secondary"
          iconStart={<ShareIcon aria-hidden />}
          onClick={() => share(tag)}
        >
          Share
        </Button>
        <Button
          variant="secondary"
          iconStart={<TrashIcon aria-hidden />}
          aria-disabled={remove.isPending || undefined}
          onClick={() =>
            remove.mutate(tag.tag, {
              onSuccess: () => toast.success(`@${tag.tag} removed`),
              onError: (error) => toast.error(error.message),
            })
          }
        >
          Remove
        </Button>
      </div>
    </div>
  );
}

function AddTag({ onDone }: { onDone: () => void }) {
  const add = useAddTag();
  const [tag, setTag] = useState("");
  const [label, setLabel] = useState("");
  return (
    <form
      className="flex flex-col gap-3 rounded-dialog bg-surface-default p-4"
      onSubmit={(event) => {
        event.preventDefault();
        add.mutate(
          { tag: tag.trim().replace(/^@/, "").toLowerCase(), label: label.trim() },
          {
            onSuccess: (made) => {
              toast.success(`@${made.tag} is yours`);
              onDone();
            },
          }
        );
      }}
    >
      <label className="flex flex-col gap-1.5">
        <span className="type-label text-fg-secondary">Name people see</span>
        <Input
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="Grace Church"
          maxLength={60}
          className="h-control-lg"
        />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="type-label text-fg-secondary">Tag</span>
        <Input
          value={tag}
          onChange={(e) => setTag(e.target.value)}
          placeholder="grace-church"
          maxLength={21}
          autoCapitalize="none"
          autoCorrect="off"
          className="h-control-lg"
        />
      </label>
      {add.isError && (
        <p role="alert" className="type-body-sm text-error-text">
          {add.error.message}
        </p>
      )}
      <div className="grid grid-cols-2 gap-2">
        <Button type="button" variant="secondary" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" aria-disabled={add.isPending || undefined}>
          {add.isPending ? "Saving…" : "Save tag"}
        </Button>
      </div>
    </form>
  );
}
