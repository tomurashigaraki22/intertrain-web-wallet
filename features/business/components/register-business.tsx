"use client";

import { PlusIcon, XIcon } from "@worldstreet/icons";
import { useState } from "react";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useRegisterBusiness } from "../hooks/use-business";

const IDEAS = ["Sales", "Offering", "Tithe", "Tickets", "Donation"];

export function RegisterBusiness({
  onBack,
  onDone,
}: {
  onBack: () => void;
  onDone: (id: string) => void;
}) {
  const register = useRegisterBusiness();
  const [name, setName] = useState("");
  const [purposes, setPurposes] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const add = (label: string) => {
    const clean = label.trim();
    if (!clean || purposes.some((p) => p.toLowerCase() === clean.toLowerCase())) return;
    setPurposes([...purposes, clean].slice(0, 20));
    setDraft("");
  };
  const ready = name.trim().length >= 2 && purposes.length > 0;

  return (
    <FlowScreen
      title="Add a business"
      description="Any shop, church, school or event. Purposes are what people pay for, so you can see the totals apart."
      onBack={onBack}
      footer={
        <>
          {register.isError && (
            <p className="type-body-sm text-error-text">{register.error.message}</p>
          )}
          <Button
            size="xl"
            disabled={!ready}
            isLoading={register.isPending}
            onClick={() => register.mutate({ name: name.trim(), purposes }, { onSuccess: onDone })}
          >
            Create business
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-6">
        <label className="flex flex-col gap-2">
          <span className="type-label">Business name</span>
          <Input
            value={name}
            maxLength={120}
            autoComplete="organization"
            placeholder="Grace Chapel"
            onChange={(e) => setName(e.target.value)}
          />
        </label>

        <div className="flex flex-col gap-2">
          <span className="type-label" id="purpose-label">
            Purposes
          </span>
          {purposes.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {purposes.map((p) => (
                <li key={p}>
                  <Button
                    size="sm"
                    variant="secondary"
                    aria-label={`Remove ${p}`}
                    onClick={() => setPurposes(purposes.filter((x) => x !== p))}
                  >
                    {p}
                    <XIcon aria-hidden />
                  </Button>
                </li>
              ))}
            </ul>
          )}
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              add(draft);
            }}
          >
            <Input
              aria-labelledby="purpose-label"
              value={draft}
              maxLength={40}
              placeholder="Type a purpose"
              onChange={(e) => setDraft(e.target.value)}
            />
            <Button
              type="submit"
              size="icon"
              variant="secondary"
              aria-label="Add purpose"
              disabled={!draft.trim()}
            >
              <PlusIcon aria-hidden />
            </Button>
          </form>
          <div className="flex flex-wrap gap-2">
            {IDEAS.filter((idea) => !purposes.includes(idea)).map((idea) => (
              <Button key={idea} size="sm" variant="ghost" onClick={() => add(idea)}>
                + {idea}
              </Button>
            ))}
          </div>
        </div>

        <p className="type-caption text-fg-muted">
          Money from taps goes to your Kash when you withdraw. Kash keeps 1% of each payment.
        </p>
      </div>
    </FlowScreen>
  );
}
