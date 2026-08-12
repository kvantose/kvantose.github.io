import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, test } from "vitest";
import { ConsentAnalytics } from "../components/analytics/ConsentAnalytics";

describe("analytics consent", () => {
  beforeEach(() => localStorage.removeItem("sudoku.analytics-consent.v1"));

  test("does not load analytics before explicit consent and remembers refusal", async () => {
    const { unmount } = render(<ConsentAnalytics measurementId="G-TEST123" />);
    const banner = await screen.findByRole("region", { name: "Настройки аналитики" });
    expect(banner).toBeInTheDocument();
    expect(document.querySelector('script[src*="googletagmanager"]')).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Не разрешать" }));
    expect(localStorage.getItem("sudoku.analytics-consent.v1")).toBe("declined");
    unmount();

    render(<ConsentAnalytics measurementId="G-TEST123" />);
    await act(() => new Promise((resolve) => setTimeout(resolve, 10)));
    expect(screen.queryByRole("region", { name: "Настройки аналитики" })).not.toBeInTheDocument();
    expect(document.querySelector('script[src*="googletagmanager"]')).toBeNull();
  });
});
