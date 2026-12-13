import { Minus, Plus } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { ApiError, bookingsApi } from "@/lib/api";
import { formatCurrency, formatEventDateParts } from "@/lib/format";
import type { BookingItem, EventItem } from "@/types/api";

interface BookTicketsDialogProps {
  event: EventItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onBooked: (booking: BookingItem) => void;
}

export function BookTicketsDialog({
  event,
  open,
  onOpenChange,
  onBooked,
}: BookTicketsDialogProps) {
  const [tickets, setTickets] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setTickets(1);
      setError(null);
    }
  }, [open, event?.id]);

  if (!event) return null;

  const maxSeats = Math.max(1, event.seats_available);
  const unitPrice = Number.parseFloat(event.ticket_price) || 0;
  const total = unitPrice * tickets;
  const { fullDateTime } = formatEventDateParts(event.date_time);

  const handleConfirm = async (e: FormEvent) => {
    e.preventDefault();
    if (!Number.isInteger(tickets) || tickets < 1 || tickets > event.seats_available) {
      setError(`Choose between 1 and ${event.seats_available} tickets.`);
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const booking = await bookingsApi.book(event.id, tickets);
      toast.success(`Booked ${booking.tickets} ticket(s) for ${event.name}`);
      onBooked(booking);
      onOpenChange(false);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Booking could not be completed."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" aria-describedby="booking-dialog-desc">
        <DialogHeader className="border-b border-dashed border-border pb-4">
          <p className="font-mono text-xs uppercase tracking-wider text-primary">
            {event.event_code}
          </p>
          <DialogTitle className="text-xl font-bold">{event.name}</DialogTitle>
          <DialogDescription id="booking-dialog-desc">
            {event.venue} · {fullDateTime}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleConfirm} className="space-y-5 pt-2">
          {error && (
            <div
              role="alert"
              className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              {error}
            </div>
          )}

          <div className="flex items-center justify-between rounded-lg border border-border bg-secondary/40 p-4">
            <div>
              <Label htmlFor="ticket-stepper-value" className="text-sm font-medium">
                Tickets
              </Label>
              <p className="text-xs text-muted-foreground">
                {event.seats_available} available · {formatCurrency(event.ticket_price)} each
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Decrease tickets"
                disabled={tickets <= 1 || submitting}
                onClick={() => setTickets((prev) => Math.max(1, prev - 1))}
              >
                <Minus className="size-4" aria-hidden="true" />
              </Button>
              <span
                id="ticket-stepper-value"
                aria-live="polite"
                className="w-8 text-center text-base font-semibold"
              >
                {tickets}
              </span>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Increase tickets"
                disabled={tickets >= maxSeats || submitting}
                onClick={() => setTickets((prev) => Math.min(maxSeats, prev + 1))}
              >
                <Plus className="size-4" aria-hidden="true" />
              </Button>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-border pt-3">
            <span className="text-sm text-muted-foreground">Total due</span>
            <span className="text-xl font-bold text-foreground">
              {formatCurrency(total)}
            </span>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Reserving..." : "Confirm booking"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
