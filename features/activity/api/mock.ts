import { mockCall } from "@/api/mock-call";
import { ledgerEntries } from "@/api/mock-ledger";
import { activity } from "./fixtures";
import { activityListSchema, type Activity } from "./schema";

function all(): Activity[] {
  const made = activityListSchema.parse(
    ledgerEntries().map(
      ({ id, kind, title, detail, counterparty, kobo, kash, direction, status, at, receipt }) => ({
        id,
        kind,
        title,
        detail,
        counterparty,
        kobo,
        kash,
        direction,
        status,
        at,
        receipt,
      })
    )
  );
  return [...made, ...activity];
}

// payments made in this session first, then the fixtures
export function getActivity(): Promise<Activity[]> {
  return mockCall(
    all(),
    all().filter((item) => !activity.includes(item))
  );
}

export function getActivityItem(id: string): Promise<Activity | null> {
  return mockCall(all().find((item) => item.id === id) ?? null);
}
