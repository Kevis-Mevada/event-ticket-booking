import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "@/App";
import { ACCESS_STORAGE_KEY, USER_STORAGE_KEY } from "@/lib/api";

function seedSession(isAdmin = false) {
  localStorage.setItem(ACCESS_STORAGE_KEY, "token-123");
  localStorage.setItem(
    USER_STORAGE_KEY,
    JSON.stringify({ id: 1, username: "maya", email: "m@e.com", is_admin: isAdmin })
  );
}

describe("Events Dashboard", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("renders upcoming event cards with ticket details and disables Book when sold out or started", async () => {
    seedSession();
    const futureIso = new Date(Date.now() + 7 * 86400_000).toISOString();
    const pastIso = new Date(Date.now() - 3600_000).toISOString();

    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify([
            {
              id: 1,
              event_code: "JAZZ-01",
              name: "Midnight Jazz Quartet",
              venue: "Blue Note Hall",
              category: "concert",
              date_time: futureIso,
              ticket_price: "45.00",
              seats_available: 12,
            },
            {
              id: 2,
              event_code: "CONF-02",
              name: "Sold Out Summit",
              venue: "Main Auditorium",
              category: "conference",
              date_time: futureIso,
              ticket_price: "90.00",
              seats_available: 0,
            },
            {
              id: 3,
              event_code: "PAST-03",
              name: "Already Started Play",
              venue: "Studio Stage",
              category: "theatre",
              date_time: pastIso,
              ticket_price: "30.00",
              seats_available: 5,
            },
          ]),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
      )
    );

    render(
      <MemoryRouter initialEntries={["/"]}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByText("Midnight Jazz Quartet")).toBeInTheDocument();
    expect(screen.getByText("Blue Note Hall")).toBeInTheDocument();
    expect(screen.getByText("JAZZ-01")).toBeInTheDocument();
    expect(screen.getByText(/12 seats left/i)).toBeInTheDocument();

    const bookButtons = screen.getAllByRole("button", { name: /book|sold out|started/i });
    expect(bookButtons[0]).toBeEnabled();
    expect(bookButtons[1]).toBeDisabled();
    expect(bookButtons[2]).toBeDisabled();
  });

  it("shows empty state when there are no upcoming events", async () => {
    seedSession();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(JSON.stringify([]), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      )
    );

    render(
      <MemoryRouter initialEntries={["/"]}>
        <App />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/no upcoming events match/i)).toBeInTheDocument();
    });
  });

  it("shows an error alert when fetching events fails", async () => {
    seedSession();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(JSON.stringify({ error: "Service unavailable." }), {
          status: 503,
          headers: { "Content-Type": "application/json" },
        })
      )
    );

    render(
      <MemoryRouter initialEntries={["/"]}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /service unavailable/i
    );
  });
});
