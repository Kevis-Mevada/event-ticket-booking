import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import App from "@/App";
import {
  ACCESS_STORAGE_KEY,
  ApiError,
  apiRequest,
  REFRESH_STORAGE_KEY,
  USER_STORAGE_KEY,
} from "@/lib/api";

function seedTokens(access = "expired-access", refresh = "valid-refresh") {
  localStorage.setItem(ACCESS_STORAGE_KEY, access);
  localStorage.setItem(REFRESH_STORAGE_KEY, refresh);
  localStorage.setItem(
    USER_STORAGE_KEY,
    JSON.stringify({ id: 1, username: "maya", email: "m@e.com", is_admin: false })
  );
}

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("apiRequest JWT refresh and retry", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    window.history.replaceState(null, "", "/");
  });

  it("refreshes expired access token on 401, saves it, and retries the original request once", async () => {
    seedTokens("old-access", "refresh-abc");

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const auth = (init?.headers as Record<string, string>)?.Authorization;

      if (url.endsWith("/auth/refresh")) {
        expect(init?.method).toBe("POST");
        expect(JSON.parse(String(init?.body))).toEqual({ refresh: "refresh-abc" });
        return jsonResponse({ access: "fresh-access" }, 200);
      }
      if (url.endsWith("/events")) {
        if (auth === "Bearer old-access") {
          return jsonResponse({ error: "Given token not valid for any token type" }, 401);
        }
        if (auth === "Bearer fresh-access") {
          return jsonResponse([{ id: 1, name: "Jazz Night" }], 200);
        }
      }
      return jsonResponse({ error: "Unexpected call" }, 500);
    });
    vi.stubGlobal("fetch", fetchMock);

    const data = await apiRequest<Array<{ id: number; name: string }>>("/events");

    expect(data).toEqual([{ id: 1, name: "Jazz Night" }]);
    expect(localStorage.getItem(ACCESS_STORAGE_KEY)).toBe("fresh-access");
    const refreshCalls = fetchMock.mock.calls.filter(([u]) =>
      String(u).endsWith("/auth/refresh")
    );
    expect(refreshCalls).toHaveLength(1);
  });

  it("shares a single refresh call across concurrent 401 requests", async () => {
    seedTokens("old-access", "refresh-shared");

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const auth = (init?.headers as Record<string, string>)?.Authorization;

      if (url.endsWith("/auth/refresh")) {
        await new Promise((r) => setTimeout(r, 20));
        return jsonResponse({ access: "shared-fresh-access" }, 200);
      }
      if (auth === "Bearer old-access") {
        return jsonResponse({ error: "Token expired" }, 401);
      }
      if (url.endsWith("/events") && auth === "Bearer shared-fresh-access") {
        return jsonResponse([{ id: 1 }], 200);
      }
      if (url.endsWith("/bookings/me") && auth === "Bearer shared-fresh-access") {
        return jsonResponse([{ id: 99 }], 200);
      }
      return jsonResponse({ error: "Unexpected" }, 500);
    });
    vi.stubGlobal("fetch", fetchMock);

    const [events, bookings] = await Promise.all([
      apiRequest<Array<{ id: number }>>("/events"),
      apiRequest<Array<{ id: number }>>("/bookings/me"),
    ]);

    expect(events).toEqual([{ id: 1 }]);
    expect(bookings).toEqual([{ id: 99 }]);
    const refreshCalls = fetchMock.mock.calls.filter(([u]) =>
      String(u).endsWith("/auth/refresh")
    );
    expect(refreshCalls).toHaveLength(1);
  });

  it("clears session and redirects to login when refresh fails", async () => {
    seedTokens("old-access", "expired-refresh");

    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith("/auth/refresh")) {
          return jsonResponse({ error: "Token is invalid or expired" }, 401);
        }
        return jsonResponse({ error: "Token expired" }, 401);
      })
    );

    render(
      <MemoryRouter initialEntries={["/"]}>
        <App />
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(localStorage.getItem(ACCESS_STORAGE_KEY)).toBeNull();
      expect(localStorage.getItem(REFRESH_STORAGE_KEY)).toBeNull();
      expect(localStorage.getItem(USER_STORAGE_KEY)).toBeNull();
      expect(screen.getByRole("button", { name: /sign in/i })).toBeInTheDocument();
    });
    expect(window.location.pathname).toBe("/login");
  });

  it("does not attempt refresh on login or refresh requests", async () => {
    seedTokens("old-access", "refresh-123");

    const fetchMock = vi.fn(async () =>
      jsonResponse({ error: "Invalid credentials" }, 401)
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      apiRequest("/auth/login", {
        method: "POST",
        body: JSON.stringify({ username: "a", password: "b" }),
      })
    ).rejects.toBeInstanceOf(ApiError);

    await expect(
      apiRequest("/auth/refresh", {
        method: "POST",
        body: JSON.stringify({ refresh: "bad" }),
      })
    ).rejects.toBeInstanceOf(ApiError);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(localStorage.getItem(ACCESS_STORAGE_KEY)).toBe("old-access");
  });

  it("never retries a protected request more than once if retry also returns 401", async () => {
    seedTokens("old-access", "refresh-123");

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith("/auth/refresh")) {
        return jsonResponse({ access: "still-rejected-access" }, 200);
      }
      return jsonResponse({ error: "Still unauthorized" }, 401);
    });
    vi.stubGlobal("fetch", fetchMock);

    await expect(apiRequest("/events")).rejects.toBeInstanceOf(ApiError);

    const eventCalls = fetchMock.mock.calls.filter(([u]) =>
      String(u).endsWith("/events")
    );
    const refreshCalls = fetchMock.mock.calls.filter(([u]) =>
      String(u).endsWith("/auth/refresh")
    );
    expect(eventCalls).toHaveLength(2);
    expect(refreshCalls).toHaveLength(1);
  });
});
