export interface AuthUser {
  id: number;
  username: string;
  email: string;
  is_admin: boolean;
}

export interface AuthResponse {
  user: AuthUser;
  access: string;
  refresh: string;
}

export interface EventItem {
  id: number;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  date_time: string;
  ticket_price: string;
  seats_available: number;
}

export interface EventInput {
  event_code: string;
  name: string;
  venue: string;
  category: string;
  date_time: string;
  ticket_price: string;
  seats_available: number;
}

export interface EventSearchParams {
  name?: string;
  venue?: string;
  category?: string;
  date_from?: string;
  date_to?: string;
  min_price?: string;
  max_price?: string;
}

export interface BookingItem {
  id: number;
  event: EventItem;
  tickets: number;
  total_price: string;
  created_at: string;
  status: "confirmed" | "cancelled";
}
