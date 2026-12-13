import type {
  AuthResponse,
  BookingItem,
  EventInput,
  EventItem,
  EventSearchParams,
} from "@/types/api";

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api"
).replace(/\/+$/, "");

export const ACCESS_STORAGE_KEY = "auth_access";
export const REFRESH_STORAGE_KEY = "auth_refresh";
export const USER_STORAGE_KEY = "auth_user";
export const SESSION_EXPIRED_EVENT = "auth:session-expired";

const NO_REFRESH_PATHS = ["/auth/login", "/auth/register", "/auth/refresh"];
let refreshPromise: Promise<string | null> | null = null;

function clearSessionAndRedirect() {
  localStorage.removeItem(ACCESS_STORAGE_KEY);
  localStorage.removeItem(REFRESH_STORAGE_KEY);
  localStorage.removeItem(USER_STORAGE_KEY);
  if (typeof window !== "undefined") {
    if (window.location.pathname !== "/login") {
      window.history.replaceState(null, "", "/login");
    }
    window.dispatchEvent(new CustomEvent(SESSION_EXPIRED_EVENT));
  }
}

async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    const refresh = localStorage.getItem(REFRESH_STORAGE_KEY);
    if (!refresh) {
      clearSessionAndRedirect();
      return null;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh }),
      });

      if (!response.ok) {
        clearSessionAndRedirect();
        return null;
      }

      const data = (await response.json()) as { access?: string };
      if (!data?.access) {
        clearSessionAndRedirect();
        return null;
      }

      localStorage.setItem(ACCESS_STORAGE_KEY, data.access);
      return data.access;
    } catch {
      clearSessionAndRedirect();
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

export class ApiError extends Error {
  status: number;
  details?: Record<string, unknown>;

  constructor(message: string, status: number, details?: Record<string, unknown>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  hasRetried = false
): Promise<T> {
  const token = localStorage.getItem(ACCESS_STORAGE_KEY);
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token && !headers.Authorization) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  const skipRefresh = NO_REFRESH_PATHS.some(
    (p) => path === p || path.startsWith(`${p}?`)
  );
  if (response.status === 401 && !hasRetried && !skipRefresh) {
    const newAccess = await refreshAccessToken();
    if (newAccess) {
      const retryHeaders = {
        ...(options.headers as Record<string, string> | undefined),
        Authorization: `Bearer ${newAccess}`,
      };
      return apiRequest<T>(path, { ...options, headers: retryHeaders }, true);
    }
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const text = await response.text();
  const data = text ? JSON.parse(text) : null;

  if (!response.ok) {
    const message =
      (data && typeof data === "object" && "error" in data && String(data.error)) ||
      `Request failed (${response.status})`;
    const details =
      data && typeof data === "object" && "details" in data
        ? (data.details as Record<string, unknown>)
        : undefined;
    throw new ApiError(message, response.status, details);
  }

  return data as T;
}

export const authApi = {
  login(username: string, password: string) {
    return apiRequest<AuthResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    });
  },
  register(username: string, email: string, password: string) {
    return apiRequest<AuthResponse>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ username, email, password }),
    });
  },
};

export const eventsApi = {
  list() {
    return apiRequest<EventItem[]>("/events");
  },
  search(params: EventSearchParams) {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== "") {
        query.set(key, String(value));
      }
    }
    const qs = query.toString();
    return apiRequest<EventItem[]>(qs ? `/events/search?${qs}` : "/events/search");
  },
  create(payload: EventInput) {
    return apiRequest<EventItem>("/events", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
  update(eventId: number, payload: EventInput) {
    return apiRequest<EventItem>(`/events/${eventId}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
  },
  remove(eventId: number) {
    return apiRequest<void>(`/events/${eventId}`, {
      method: "DELETE",
    });
  },
  addSeats(eventId: number, seats: number) {
    return apiRequest<EventItem>(`/events/${eventId}/add-seats`, {
      method: "POST",
      body: JSON.stringify({ seats }),
    });
  },
};

export const bookingsApi = {
  book(eventId: number, tickets: number) {
    return apiRequest<BookingItem>(`/events/${eventId}/book`, {
      method: "POST",
      body: JSON.stringify({ tickets }),
    });
  },
  myBookings() {
    return apiRequest<BookingItem[]>("/bookings/me");
  },
  cancel(bookingId: number) {
    return apiRequest<BookingItem>(`/bookings/${bookingId}/cancel`, {
      method: "POST",
    });
  },
};
