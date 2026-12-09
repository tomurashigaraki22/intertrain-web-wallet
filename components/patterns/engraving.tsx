// the full-screen moments sit on a still banknote engraving, pinned to the screen so scrolling never lifts it
export function Engraving() {
  return <div aria-hidden className="engraving pointer-events-none fixed inset-x-0 bottom-0" />;
}
