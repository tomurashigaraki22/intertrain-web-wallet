import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { activity } from "../api/fixtures";
import { activityListSchema } from "../api/schema";
import { ActivityList } from "./activity-list";

describe("ActivityList", () => {
  it("keeps the fixtures in the shape the live service must return", () => {
    expect(() => activityListSchema.parse(activity)).not.toThrow();
  });

  it("shows money received as a gain with a plus sign", () => {
    render(<ActivityList items={activity} />);
    const received = screen.getByText("From Tunde Bakare").closest("li");
    expect(received).toHaveTextContent("Received +₦25,000.00");
  });

  it("labels pending and failed payments in words", () => {
    render(<ActivityList items={activity} />);
    expect(screen.getByText("Pending")).toBeInTheDocument();
    expect(screen.getByText("Failed")).toBeInTheDocument();
  });

  it("hides every amount when balances are hidden", () => {
    render(<ActivityList items={activity} isHidden />);
    expect(screen.queryByText(/₦25,000/)).not.toBeInTheDocument();
    expect(screen.getAllByText("Hidden")).toHaveLength(activity.length);
  });
});
