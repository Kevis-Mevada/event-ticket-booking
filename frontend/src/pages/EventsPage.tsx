import { useCallback, useEffect, useState } from "react";
import { BookTicketsDialog } from "@/components/BookTicketsDialog";
import { EventFiltersBar } from "@/components/EventFiltersBar";
import { EventTicketCard } from "@/components/EventTicketCard";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError, eventsApi } from "@/lib/api";
import type { BookingItem, EventItem, EventSearchParams } from "@/types/api";

const EMPTY_FILTERS: EventSearchParams = {
  name: "",
  venue: "",
  category: "",
  date_from: "",
  date_to: "",
  min_price: "",
  max_price: "",
};

function hasActiveFilter(params: EventSearchParams): boolean {
  return Object.values(params).some((val) => Boolean(val && val.trim()));
}

export function EventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [filters, setFilters] = useState<EventSearchParams>(EMPTY_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);

  const fetchEvents = useCallback(async (searchParams?: EventSearchParams) => {
    setLoading(true);
    setError(null);
    try {
      const data =
        searchParams && hasActiveFilter(searchParams)
          ? await eventsApi.search(searchParams)
          : await eventsApi.list();
      setEvents(data);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to load upcoming events."
      );
      setEvents([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchEvents();
  }, [fetchEvents]);

  const handleReset = () => {
    setFilters(EMPTY_FILTERS);
    void fetchEvents();
  };

  const handleBooked = (booking: BookingItem) => {
    setEvents((prev) =>
      prev.map((item) =>
        item.id === booking.event.id
          ? { ...item, seats_available: booking.event.seats_available }
          : item
      )
    );
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-col justify-between gap-3 border-b border-border pb-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">
            Box Office Schedule
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">Upcoming Events</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Browse live dates, check seat counts, and reserve your pass.
          </p>
        </div>
        {!loading && !error && (
          <Badge variant="secondary" className="self-start sm:self-auto">
            {events.length} {events.length === 1 ? "event" : "events"} listed
          </Badge>
        )}
      </div>

      <EventFiltersBar
        filters={filters}
        onChange={setFilters}
        onSearch={() => void fetchEvents(filters)}
        onReset={handleReset}
        loading={loading}
      />

      {error && (
        <div
          role="alert"
          className="mb-6 rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div
          aria-label="Loading upcoming events"
          className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          {Array.from({ length: 6 }).map((_, idx) => (
            <Skeleton key={idx} className="h-52 rounded-xl" />
          ))}
        </div>
      ) : events.length === 0 && !error ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center">
          <p className="text-base font-medium text-foreground">
            No upcoming events match your view right now.
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Check back soon or adjust your search filters.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventTicketCard
              key={event.id}
              event={event}
              onBook={(evt) => setSelectedEvent(evt)}
            />
          ))}
        </div>
      )}

      <BookTicketsDialog
        event={selectedEvent}
        open={Boolean(selectedEvent)}
        onOpenChange={(open) => {
          if (!open) setSelectedEvent(null);
        }}
        onBooked={handleBooked}
      />
    </section>
  );
}
