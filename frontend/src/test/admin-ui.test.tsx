import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "@/App";
import { ACCESS_STORAGE_KEY, USER_STORAGE_KEY } from "@/lib/api";

function seedSession(isAdmin: boolean) {
  localStorage.setItem(ACCESS_STORAGE_KEY, "token-123");
  localStorage.setItem(
    USER_STORAGE_KEY,
    JSON.stringify({
      id: 1,
      username: isAdmin ? "boss" : "maya",
      email: "u@e.com",
      is_admin: isAdmin,
    })
  );
}

describe("Admin Box Office UI", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("hides Box Office nav and blocks /admin for non-admin users", async () => {
    seedSession(false);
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
      <MemoryRouter initialEntries={["/admin"]}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByText(/upcoming events/i)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /box office/i })).not.toBeInTheDocument();
  });

  it("lets admin create, edit, add seats, and delete an event", async () => {
    seedSession(true);
    const futureIso = "2026-12-25T19:00:00Z";
    let eventsState = [
      {
        id: 1,
        event_code: "GALA-01",
        name: "Winter Gala",
        venue: "Civic Hall",
        category: "concert",
        date_time: futureIso,
        ticket_price: "55.00",
        seats_available: 20,
      },
    ];

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = (init?.method || "GET").toUpperCase();

      if (url.endsWith("/events") && method === "GET") {
        return new Response(JSON.stringify(eventsState), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (url.endsWith("/events") && method === "POST") {
        const body = JSON.parse(String(init?.body));
        const created = { id: 2, ...body };
        eventsState = [...eventsState, created];
        return new Response(JSON.stringify(created), {
          status: 201,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (url.endsWith("/events/1") && method === "PUT") {
        const body = JSON.parse(String(init?.body));
        const updated = { id: 1, ...body };
        eventsState = eventsState.map((e) => (e.id === 1 ? updated : e));
        return new Response(JSON.stringify(updated), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (url.endsWith("/events/1/add-seats") && method === "POST") {
        const body = JSON.parse(String(init?.body));
        eventsState = eventsState.map((e) =>
          e.id === 1 ? { ...e, seats_available: e.seats_available + body.seats } : e
        );
        return new Response(JSON.stringify(eventsState[0]), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (url.endsWith("/events/2") && method === "DELETE") {
        eventsState = eventsState.filter((e) => e.id !== 2);
        return new Response(null, { status: 204 });
      }
      return new Response(JSON.stringify({ error: "Not found" }), { status: 404 });
    });
    vi.stubGlobal("fetch", fetchMock);

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/admin"]}>
        <App />
      </MemoryRouter>
    );

    expect(await screen.findByText("Winter Gala")).toBeInTheDocument();

    // Create event
    await user.click(screen.getByRole("button", { name: /new event/i }));
    const createDialog = screen.getByRole("dialog");
    await user.type(within(createDialog).getByLabelText(/event code/i), "EXPO-02");
    await user.type(within(createDialog).getByLabelText(/event name/i), "Design Expo");
    await user.type(within(createDialog).getByLabelText(/venue/i), "Pier 27");
    await user.click(within(createDialog).getByRole("combobox", { name: /category/i }));
    await user.click(screen.getByRole("option", { name: /conference/i }));
    await user.type(within(createDialog).getByLabelText(/date & time/i), "2026-12-28T10:00");
    await user.type(within(createDialog).getByLabelText(/ticket price/i), "75.00");
    await user.type(within(createDialog).getByLabelText(/seats available/i), "40");
    await user.click(within(createDialog).getByRole("button", { name: /create event/i }));

    expect(await screen.findByText("Design Expo")).toBeInTheDocument();

    // Add seats to Winter Gala
    await user.click(
      screen.getByRole("button", { name: /add seats for winter gala/i })
    );
    const seatsDialog = screen.getByRole("dialog");
    const seatsInput = within(seatsDialog).getByLabelText(/seats to add/i);
    await user.clear(seatsInput);
    await user.type(seatsInput, "30");
    await user.click(within(seatsDialog).getByRole("button", { name: /add seats/i }));

    await waitFor(() => {
      expect(screen.getByText("50")).toBeInTheDocument();
    });

    // Edit Winter Gala
    await user.click(screen.getByRole("button", { name: /edit winter gala/i }));
    const editDialog = screen.getByRole("dialog");
    const nameInput = within(editDialog).getByLabelText(/event name/i);
    await user.clear(nameInput);
    await user.type(nameInput, "Winter Gala Deluxe");
    await user.click(within(editDialog).getByRole("button", { name: /save changes/i }));

    expect(await screen.findByText("Winter Gala Deluxe")).toBeInTheDocument();

    // Delete Design Expo with AlertDialog
    await user.click(screen.getByRole("button", { name: /delete design expo/i }));
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /yes, delete event/i }));

    await waitFor(() => {
      expect(screen.queryByText("Design Expo")).not.toBeInTheDocument();
    });
  });
});
