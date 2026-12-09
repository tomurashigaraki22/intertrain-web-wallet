import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { TapRefused } from "@/lib/card-tap";
import { TapRefusedPrompt } from "./tap-refused-prompt";

describe("TapRefusedPrompt", () => {
  it("opens Android's NFC settings when NFC is off and lets the person try again", () => {
    const onRetry = vi.fn();
    render(<TapRefusedPrompt refusal={new TapRefused("", "nfc_off")} onRetry={onRetry} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Turn on NFC");
    expect(screen.getByRole("link", { name: /NFC settings/ })).toHaveAttribute(
      "href",
      "intent:#Intent;action=android.settings.NFC_SETTINGS;end"
    );
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("does not tell someone with NFC on to turn it on, and shows what the phone said", () => {
    render(
      <TapRefusedPrompt
        refusal={new TapRefused("", "refused", "NotAllowedError: The operation is not allowed.")}
        onRetry={() => {}}
      />
    );
    const alert = screen.getByRole("alert");
    expect(alert).not.toHaveTextContent("Turn on NFC");
    expect(alert).toHaveTextContent("Couldn't start the card reader");
    expect(alert).toHaveTextContent("Phone said: NotAllowedError: The operation is not allowed.");
    expect(screen.queryByRole("link", { name: /NFC settings/ })).toBeNull();
  });
});
