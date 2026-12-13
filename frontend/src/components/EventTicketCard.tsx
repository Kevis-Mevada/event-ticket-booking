import { MapPin, Ticket } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatCurrency, formatEventDateParts, isEventStarted } from "@/lib/format";
import type { EventItem } from "@/types/api";

interface EventTicketCardProps {
  event: EventItem;
  onBook?: (event: EventItem) => void;
}

export function EventTicketCard({ event, onBook }: EventTicketCardProps) {
  const started = isEventStarted(event.date_time);
  const soldOut = event.seats_available <= 0;
  const disabled = started || soldOut;
  const { month, day, weekdayTime } = formatEventDateParts(event.date_time);

  let buttonLabel = "Book";
  if (started) buttonLabel = "Started";
  else if (soldOut) buttonLabel = "Sold Out";

  return (
    <Card className="group flex flex-col justify-between overflow-hidden border-border bg-card transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md">
      <div className="flex gap-4 p-5">
        <div
          aria-label={`Event date ${month} ${day}`}
          className="flex h-16 w-14 shrink-0 flex-col items-center justify-center rounded-md border border-border bg-secondary/80 text-center"
        >
          <span className="text-[10px] font-semibold tracking-wider text-primary">
            {month}
          </span>
          <span className="text-xl font-bold leading-none text-foreground">
            {day}
          </span>
        </div>

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="capitalize">
              {event.category}
            </Badge>
            <span className="font-mono text-xs text-muted-foreground">
              {event.event_code}
            </span>
          </div>
          <h2 className="line-clamp-2 text-lg font-semibold leading-snug text-foreground">
            {event.name}
          </h2>
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <MapPin className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
            <span className="truncate">{event.venue}</span>
          </p>
          <p className="text-xs text-muted-foreground">{weekdayTime}</p>
        </div>
      </div>

      <div className="relative border-t border-dashed border-border bg-muted/35 px-5 py-3.5">
        <span
          aria-hidden="true"
          className="absolute -top-2 -left-2 size-4 rounded-full border border-border bg-background"
        />
        <span
          aria-hidden="true"
          className="absolute -top-2 -right-2 size-4 rounded-full border border-border bg-background"
        />
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-base font-bold text-foreground">
              {formatCurrency(event.ticket_price)}
            </p>
            <p className="flex items-center gap-1 text-xs text-muted-foreground">
              <Ticket className="size-3" aria-hidden="true" />
              {soldOut ? "0 seats left" : `${event.seats_available} seats left`}
            </p>
          </div>
          <Button
            size="sm"
            disabled={disabled}
            onClick={() => onBook?.(event)}
            aria-label={
              disabled
                ? `${event.name} — ${buttonLabel}`
                : `Book tickets for ${event.name}`
            }
          >
            {buttonLabel}
          </Button>
        </div>
      </div>
    </Card>
  );
}
