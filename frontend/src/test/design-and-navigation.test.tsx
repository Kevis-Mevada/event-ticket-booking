import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "@/App";
import { ACCESS_STORAGE_KEY, USER_STORAGE_KEY } from "@/lib/api";

function seedSession(isAdmin = true) {
  localStorage.setItem(ACCESS_STORAGE_KEY, "token-123");
  localStorage.setItem(
    USER_STORAGE_KEY,
    JSON.stringify({
      id: 1,
      username: "boss",
      email: "boss@example.com",
      is_admin: isAdmin,
    })
  );
}

describe("Navigation Sheet and Booking Tabs", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("opens mobile Sheet navigation and navigates to My Bookings", async () => {
    seedSession(true);
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(JSON.stringify([]), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        })
      )
    );

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/"]}>
        <App />
      </MemoryRouter>
    );

    await user.click(
      screen.getByRole("button", { name: /open navigation menu/i })
    );
    const mobileNav = screen.getByRole("navigation", {
      name: /mobile navigation/i,
    });
    expect(mobileNav).toBeInTheDocument();

    const bookingsLink = screen
      .getAllByRole("link", { name: /my bookings/i })
      .find((el) => mobileNav.contains(el));
    expect(bookingsLink).toBeDefined();
    await user.click(bookingsLink!);

    expect(await screen.findByText(/ticket wallet/i)).toBeInTheDocument();
  });

  it("filters My Bookings by status using Tabs (All, Confirmed, Cancelled)", async () => {
    seedSession(false);
    const futureIso = new Date(Date.now() + 5 * 86400_000).toISOString();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify([
            {
              id: 1,
              event: {
                id: 10,
                event_code: "CONF-1",
                name: "Active Summit",
                venue: "Hall A",
                category: "conference",
                date_time: futureIso,
                ticket_price: "50.00",
                seats_available: 10,
              },
              tickets: 1,
              total_price: "50.00",
              created_at: new Date().toISOString(),
              status: "confirmed",
            },
            {
              id: 2,
              event: {
                id: 11,
                event_code: "CAN-2",
                name: "Cancelled Show",
                venue: "Hall B",
                category: "theatre",
                date_time: futureIso,
                ticket_price: "30.00",
                seats_available: 20,
              },
              tickets: 2,
              total_price: "60.00",
              created_at: new Date().toISOString(),
              status: "cancelled",
            },
          ]),
          { status: 200, headers: { "Content-Type": "application/json" } }
        )
      )
    );

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/bookings"]}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByText("Active Summit")).toBeInTheDocument();
    expect(screen.getByText("Cancelled Show")).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: /confirmed/i }));
    expect(screen.getByText("Active Summit")).toBeInTheDocument();
    expect(screen.queryByText("Cancelled Show")).not.toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: /cancelled/i }));
    expect(screen.queryByText("Active Summit")).not.toBeInTheDocument();
    expect(screen.getByText("Cancelled Show")).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: /all/i }));
    expect(screen.getByText("Active Summit")).toBeInTheDocument();
    expect(screen.getByText("Cancelled Show")).toBeInTheDocument();
  });
});
