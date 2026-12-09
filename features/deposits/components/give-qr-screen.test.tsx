import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { GiveQrScreen } from "./give-qr-screen";

describe("GiveQrScreen", () => {
  it("shows a code and link for this site's give page", () => {
    render(<GiveQrScreen />);
    expect(screen.getByRole("img", { name: "Code that opens the offering page" })).toBeVisible();
    expect(screen.getByText(`${window.location.host}/give/`)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Give from this phone/ }).getAttribute("href")).toMatch(
      /^\/give\/?$/
    );
  });
});
