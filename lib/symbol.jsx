// How WSK is shown to people: a capital K with a raised ESP.
// The chain's own ticker is still WSK; this is display only.
export const WSK_TEXT = "Kᴱˢᴾ"; // for places that only take a string (titles, alerts, <option>)

export function Wsk() {
  return (
    <span className="wsk" aria-label="WSK">
      K<sup>ESP</sup>
    </span>
  );
}
