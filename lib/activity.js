// A small on-device log of what this app did (sends, deposits). The chain index has no per-account
// history feed yet, so full history lives on the explorer; this is the part we can show instantly.
const KEY = "intertrain-wallet.activity.v1";
const read = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || [];
  } catch {
    return [];
  }
};
const write = (list) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, 100)));
  } catch {}
};

export const getActivity = () => read();
export function addActivity(entry) {
  const item = {
    id: entry.id || `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    time: Date.now(),
    status: "confirmed",
    ...entry,
  };
  write([item, ...read().filter((x) => x.id !== item.id)]);
  return item.id;
}
export function updateActivity(id, patch) {
  write(read().map((x) => (x.id === id ? { ...x, ...patch } : x)));
}
