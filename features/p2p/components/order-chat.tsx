"use client";

import { SendIcon } from "@worldstreet/icons";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { Order } from "../api/schema";
import { useSendMessage } from "../hooks/use-p2p";

const time = new Intl.DateTimeFormat("en-NG", { hour: "2-digit", minute: "2-digit" });

const QUICK: Record<Order["side"], string[]> = {
  buy: ["I've sent the money", "Please release when you can", "Which bank should I use?"],
  sell: ["Have you sent it?", "I've not received it yet", "Received, releasing now"],
};

// order updates and the merchant chat in one thread, the way trade apps keep the record
export function OrderChat({ order }: { order: Order }) {
  const send = useSendMessage();
  const [text, setText] = useState("");
  const first = order.merchant.name.split(" ")[0] ?? order.merchant.name;
  const canWrite = order.status !== "canceled";

  const submit = (message: string) => {
    if (!message.trim()) return;
    send.mutate({ id: order.id, text: message }, { onSuccess: () => setText("") });
  };

  return (
    <section aria-labelledby="chat" className="flex flex-col gap-2">
      <h2 id="chat" className="flex items-baseline justify-between px-1 type-label">
        <span className="text-fg-secondary">Chat with {first}</span>
        <span className="type-caption text-fg-muted">Order {order.reference}</span>
      </h2>
      <div className="flex flex-col gap-3 rounded-dialog bg-surface-default p-3">
        <ul className="flex flex-col gap-2" aria-live="polite">
          {order.log.map((entry, index) => (
            <li
              key={`${entry.at}-${index}`}
              className={cn(
                "flex max-w-xs flex-col gap-0.5 rounded-card px-3.5 py-2.5",
                entry.from === "you"
                  ? "self-end bg-inverse-solid text-inverse-on-solid"
                  : entry.from === "merchant"
                    ? "self-start bg-surface-elevated"
                    : "max-w-full self-center bg-transparent px-2 py-1 text-center text-fg-muted"
              )}
            >
              {entry.from === "merchant" && (
                <span className="type-caption font-medium text-fg-secondary">{first}</span>
              )}
              <span className={entry.from === "system" ? "type-caption" : "type-body-sm"}>
                {entry.text}
              </span>
              <span
                className={cn(
                  "type-caption",
                  entry.from === "you" ? "opacity-70" : "text-fg-muted"
                )}
              >
                {time.format(new Date(entry.at))}
              </span>
            </li>
          ))}
        </ul>

        {canWrite && (
          <>
            <div className="-mx-3 flex gap-2 overflow-x-auto px-3">
              {QUICK[order.side].map((reply) => (
                <button
                  key={reply}
                  type="button"
                  disabled={send.isPending}
                  onClick={() => submit(reply)}
                  className="press h-8 shrink-0 cursor-pointer rounded-pill bg-surface-hover px-3 type-caption font-medium text-fg transition-[background-color,scale] hover:bg-surface-strong disabled:opacity-50"
                >
                  {reply}
                </button>
              ))}
            </div>
            <form
              className="flex items-center gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                submit(text);
              }}
            >
              <Input
                value={text}
                onChange={(event) => setText(event.target.value)}
                placeholder={`Message ${first}`}
                aria-label={`Message ${first}`}
                maxLength={500}
                enterKeyHint="send"
              />
              <Button
                type="submit"
                size="icon"
                aria-label="Send message"
                isLoading={send.isPending}
                disabled={!text.trim()}
              >
                <SendIcon aria-hidden />
              </Button>
            </form>
            {send.error && (
              <p role="alert" className="type-caption text-error-text">
                {send.error.message}
              </p>
            )}
            <p className="type-caption text-fg-muted">
              Keep every message here. Never share your PIN, and never pay outside this order.
            </p>
          </>
        )}
      </div>
    </section>
  );
}
