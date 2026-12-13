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

describe("My Bookings Page", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("renders user bookings, shows Cancel only on confirmed upcoming bookings, and cancels via AlertDialog", async () => {
    seedSession();
    const futureIso = new Date(Date.now() + 7 * 86400_000).toISOString();
    const pastIso = new Date(Date.now() - 86400_000).toISOString();
    const bookings = [
      {
        id: 101,
        event: {
          id: 1,
          event_code: "EVT-1",
          name: "Future Concert",
          venue: "Main Hall",
          category: "concert",
          date_time: futureIso,
          ticket_price: "50.00",
          seats_available: 8,
        },
        tickets: 2,
        total_price: "100.00",
        created_at: new Date().toISOString(),
        status: "confirmed",
      },
      {
        id: 102,
        event: {
          id: 2,
          event_code: "EVT-2",
          name: "Already Cancelled Gala",
          venue: "Grand Ballroom",
          category: "theatre",
          date_time: futureIso,
          ticket_price: "40.00",
          seats_available: 15,
        },
        tickets: 1,
        total_price: "40.00",
        created_at: new Date().toISOString(),
        status: "cancelled",
      },
      {
        id: 103,
        event: {
          id: 3,
          event_code: "EVT-3",
          name: "Past Conference",
          venue: "Hall B",
          category: "conference",
          date_time: pastIso,
          ticket_price: "75.00",
          seats_available: 5,
        },
        tickets: 1,
        total_price: "75.00",
        created_at: pastIso,
        status: "confirmed",
      },
    ];

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/bookings/101/cancel")) {
        expect(init?.method).toBe("POST");
        return new Response(
          JSON.stringify({ ...bookings[0], status: "cancelled" }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      }
      if (url.endsWith("/bookings/me")) {
        return new Response(JSON.stringify(bookings), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      return new Response(JSON.stringify([]), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    });
    vi.stubGlobal("fetch", fetchMock);

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/bookings"]}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByText("Future Concert")).toBeInTheDocument();
    expect(screen.getByText("Already Cancelled Gala")).toBeInTheDocument();
    expect(screen.getByText("Past Conference")).toBeInTheDocument();
    expect(screen.getByText("$100.00")).toBeInTheDocument();

    const cancelButtons = screen.getAllByRole("button", { name: /cancel booking/i });
    expect(cancelButtons).toHaveLength(1);

    await user.click(cancelButtons[0]);
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /yes, cancel booking/i }));

    await waitFor(() => {
      expect(
        screen.queryByRole("button", { name: /cancel booking/i })
      ).not.toBeInTheDocument();
    });
  });
});
