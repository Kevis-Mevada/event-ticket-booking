import { render, screen, waitFor, within } from "@testing-library/react";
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

describe("Booking Dialog", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("opens booking dialog, steps ticket count, updates total, submits booking, and decrements displayed seats", async () => {
    seedSession();
    const futureIso = new Date(Date.now() + 7 * 86400_000).toISOString();
    const initialEvent = {
      id: 10,
      event_code: "LIVE-10",
      name: "Acoustic Evening",
      venue: "Town Hall",
      category: "concert",
      date_time: futureIso,
      ticket_price: "25.00",
      seats_available: 3,
    };

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/events/10/book")) {
        expect(init?.method).toBe("POST");
        expect(JSON.parse(String(init?.body))).toEqual({ tickets: 2 });
        return new Response(
          JSON.stringify({
            id: 99,
            event: { ...initialEvent, seats_available: 1 },
            tickets: 2,
            total_price: "50.00",
            created_at: new Date().toISOString(),
            status: "confirmed",
          }),
          { status: 201, headers: { "Content-Type": "application/json" } }
        );
      }
      return new Response(JSON.stringify([initialEvent]), {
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

    await user.click(
      await screen.findByRole("button", { name: /book tickets for acoustic evening/i })
    );

    const dialog = screen.getByRole("dialog");
    const decrementBtn = within(dialog).getByRole("button", { name: /decrease tickets/i });
    const incrementBtn = within(dialog).getByRole("button", { name: /increase tickets/i });

    expect(decrementBtn).toBeDisabled();
    expect(within(dialog).getByText("$25.00")).toBeInTheDocument();

    await user.click(incrementBtn);
    expect(decrementBtn).toBeEnabled();
    expect(within(dialog).getByText("$50.00")).toBeInTheDocument();

    await user.click(incrementBtn);
    expect(incrementBtn).toBeDisabled();

    await user.click(decrementBtn);
    await user.click(screen.getByRole("button", { name: /confirm booking/i }));

    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
    expect(screen.getByText(/1 seats left/i)).toBeInTheDocument();
  });

  it("displays API rejection inside dialog without closing or changing seat count", async () => {
    seedSession();
    const futureIso = new Date(Date.now() + 7 * 86400_000).toISOString();
    const initialEvent = {
      id: 11,
      event_code: "FULL-11",
      name: "Chamber Music",
      venue: "Studio",
      category: "concert",
      date_time: futureIso,
      ticket_price: "40.00",
      seats_available: 2,
    };

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith("/events/11/book")) {
          return new Response(
            JSON.stringify({ error: "Not enough seats available." }),
            { status: 400, headers: { "Content-Type": "application/json" } }
          );
        }
        return new Response(JSON.stringify([initialEvent]), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      })
    );

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/"]}>
        <App />
      </MemoryRouter>
    );

    await user.click(
      await screen.findByRole("button", { name: /book tickets for chamber music/i })
    );
    await user.click(screen.getByRole("button", { name: /confirm booking/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /not enough seats available/i
    );
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText(/2 seats left/i)).toBeInTheDocument();
  });
});
