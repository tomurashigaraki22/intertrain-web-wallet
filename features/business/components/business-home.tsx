"use client";

import { ContactlessIcon, PlusIcon, StoreIcon } from "@worldstreet/icons";
import Link from "next/link";
import { FlowScreen } from "@/components/patterns/flow-screen";
import { Button } from "@/components/ui/button";
import { ListGroup, ListRow, RowIcon } from "@/components/ui/list-group";
import { useBusinesses } from "../hooks/use-business";
import { Failed, Loading } from "./states";

export function BusinessHome({ onBack }: { onBack: () => void }) {
  const list = useBusinesses();

  return (
    <FlowScreen
      title="Business"
      description="Take Kash Card taps at your shop, church or event on any Android phone."
      onBack={onBack}
      footer={
        list.data?.enabled && (
          <Button size="xl" asChild>
            <Link href="/business/new/">
              <PlusIcon aria-hidden />
              Add a business
            </Link>
          </Button>
        )
      }
    >
      {list.isPending ? (
        <Loading label="Loading your businesses" />
      ) : list.isError ? (
        <Failed
          title="We couldn't load your businesses"
          message={list.error.message}
          onRetry={() => void list.refetch()}
        />
      ) : !list.data.enabled ? (
        <p className="rounded-dialog bg-surface-default px-4 py-5 text-center type-body-sm text-fg-muted">
          Business payments are coming soon.
        </p>
      ) : (
        <div className="flex flex-col gap-6">
          {list.data.tills.length > 0 && (
            <ListGroup title="Take payments">
              {list.data.tills.map((till) => (
                <ListRow
                  key={till.terminalId}
                  title={till.merchantName}
                  detail={till.label}
                  leading={
                    <RowIcon>
                      <ContactlessIcon aria-hidden className="size-glyph-md" />
                    </RowIcon>
                  }
                  href={`/business/pay/?till=${encodeURIComponent(till.terminalId)}`}
                />
              ))}
            </ListGroup>
          )}

          {list.data.businesses.length === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-dialog bg-surface-default px-4 py-6 text-center">
              <StoreIcon aria-hidden className="size-icon-md text-fg-muted" />
              <p className="type-body font-medium">No business yet</p>
              <p className="max-w-xs type-body-sm text-fg-muted">
                Add one, then pair the phones your team will use to take taps.
              </p>
            </div>
          ) : (
            <ListGroup title="Your businesses">
              {list.data.businesses.map((b) => (
                <ListRow
                  key={b.id}
                  title={b.name}
                  leading={
                    <RowIcon>
                      <StoreIcon aria-hidden className="size-glyph-md" />
                    </RowIcon>
                  }
                  href={`/business/view/?id=${encodeURIComponent(b.id)}`}
                />
              ))}
            </ListGroup>
          )}

          <Button variant="ghost" asChild>
            <Link href="/business/pair/">Got a code from a business? Pair this phone</Link>
          </Button>
        </div>
      )}
    </FlowScreen>
  );
}
