import { useEffect, useState } from "react";
import { eventsApi } from "@/lib/api";
import type { EventItem } from "@/types/api";

export function EventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);

  useEffect(() => {
    let active = true;
    eventsApi
      .list()
      .then((data) => {
        if (active) setEvents(data);
      })
      .catch(() => {
        if (active) setEvents([]);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-bold tracking-tight">Upcoming Events</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {events.length} events scheduled
      </p>
    </section>
  );
}
