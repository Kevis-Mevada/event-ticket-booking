import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "@/App";

function mockJsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("API client, AuthContext, and Login/Register", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("logs in an existing user, persists token, and calls protected routes with Bearer header", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith("/auth/login")) {
        expect(init?.method).toBe("POST");
        return mockJsonResponse({
          user: { id: 1, username: "maya", email: "maya@example.com", is_admin: false },
          access: "jwt-access-123",
          refresh: "jwt-refresh-123",
        });
      }
      if (url.endsWith("/events")) {
        expect((init?.headers as Record<string, string>)?.Authorization).toBe(
          "Bearer jwt-access-123"
        );
        return mockJsonResponse([]);
      }
      return mockJsonResponse({ error: "Not found" }, 404);
    });
    vi.stubGlobal("fetch", fetchMock);

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/login"]}>
        <App />
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText(/username/i), "maya");
    await user.type(screen.getByLabelText(/password/i), "Pass123!");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => {
      expect(localStorage.getItem("auth_access")).toBe("jwt-access-123");
      expect(screen.getByText(/maya/i)).toBeInTheDocument();
    });
  });

  it("shows API error message when login fails with 401", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        mockJsonResponse({ error: "Invalid username or password." }, 401)
      )
    );

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/login"]}>
        <App />
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText(/username/i), "maya");
    await user.type(screen.getByLabelText(/password/i), "wrong");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /invalid username or password/i
    );
  });

  it("registers a new user and logs out cleanly", async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/auth/register")) {
        return mockJsonResponse(
          {
            user: { id: 2, username: "arjun", email: "arjun@example.com", is_admin: false },
            access: "reg-access-456",
            refresh: "reg-refresh-456",
          },
          201
        );
      }
      return mockJsonResponse([]);
    });
    vi.stubGlobal("fetch", fetchMock);

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/register"]}>
        <App />
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText(/username/i), "arjun");
    await user.type(screen.getByLabelText(/email/i), "arjun@example.com");
    await user.type(screen.getByLabelText(/password/i), "Secret123!");
    await user.click(screen.getByRole("button", { name: /create account/i }));

    await waitFor(() => {
      expect(localStorage.getItem("auth_access")).toBe("reg-access-456");
    });

    await user.click(screen.getByRole("button", { name: /arjun/i }));
    await user.click(screen.getByRole("menuitem", { name: /sign out/i }));

    expect(localStorage.getItem("auth_access")).toBeNull();
    expect(screen.getByRole("button", { name: /sign in/i })).toBeInTheDocument();
  });
});
