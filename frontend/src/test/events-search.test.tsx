import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "@/App";
import { ACCESS_STORAGE_KEY, USER_STORAGE_KEY } from "@/lib/api";

function seedSession() {
  localStorage.setItem(ACCESS_STORAGE_KEY, "token-123");
  localStorage.setItem(
    USER_STORAGE_KEY,
    JSON.stringify({ id: 1, username: "maya", email: "m@e.com", is_admin: false })
  );
}

describe("Events Search and Filters", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("queries /events/search with name, venue, category, date range, and price range, and resets back to /events", async () => {
    seedSession();
    const futureIso = new Date(Date.now() + 7 * 86400_000).toISOString();
    const allEvents = [
      {
        id: 1,
        event_code: "JAZZ-01",
        name: "Summer Jazz",
        venue: "Blue Note",
        category: "concert",
        date_time: futureIso,
        ticket_price: "45.00",
        seats_available: 20,
      },
      {
        id: 2,
        event_code: "TECH-02",
        name: "Tech Conf",
        venue: "Expo Center",
        category: "conference",
        date_time: futureIso,
        ticket_price: "150.00",
        seats_available: 50,
      },
    ];

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes("/events/search")) {
        return new Response(JSON.stringify([allEvents[0]]), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      return new Response(JSON.stringify(allEvents), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/"]}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByText("Tech Conf")).toBeInTheDocument();

    await user.type(screen.getByLabelText(/event name/i), "jazz");
    await user.type(screen.getByLabelText(/venue/i), "blue");
    await user.click(screen.getByRole("combobox", { name: /category/i }));
    await user.click(screen.getByRole("option", { name: /concert/i }));
    await user.type(screen.getByLabelText(/from date/i), "2026-12-01");
    await user.type(screen.getByLabelText(/to date/i), "2026-12-31");
    await user.type(screen.getByLabelText(/min price/i), "20");
    await user.type(screen.getByLabelText(/max price/i), "60");
    await user.click(screen.getByRole("button", { name: /search/i }));

    await waitFor(() => {
      const searchCall = fetchMock.mock.calls.find(([req]) =>
        String(req).includes("/events/search")
      );
      expect(searchCall).toBeDefined();
      const calledUrl = String(searchCall![0]);
      expect(calledUrl).toContain("name=jazz");
      expect(calledUrl).toContain("venue=blue");
      expect(calledUrl).toContain("category=concert");
      expect(calledUrl).toContain("date_from=2026-12-01");
      expect(calledUrl).toContain("date_to=2026-12-31");
      expect(calledUrl).toContain("min_price=20");
      expect(calledUrl).toContain("max_price=60");
    });

    expect(screen.queryByText("Tech Conf")).not.toBeInTheDocument();
    expect(screen.getByText("Summer Jazz")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /reset/i }));
    expect(await screen.findByText("Tech Conf")).toBeInTheDocument();
  });
});
