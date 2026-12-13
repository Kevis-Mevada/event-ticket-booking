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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ApiError, eventsApi } from "@/lib/api";
import type { EventInput, EventItem } from "@/types/api";

interface AdminEventFormDialogProps {
  event: EventItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: (saved: EventItem, isEdit: boolean) => void;
}

const CATEGORIES = ["concert", "conference", "sports", "theatre"];

function toLocalInputValue(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function AdminEventFormDialog({
  event,
  open,
  onOpenChange,
  onSaved,
}: AdminEventFormDialogProps) {
  const isEdit = Boolean(event);
  const [eventCode, setEventCode] = useState("");
  const [name, setName] = useState("");
  const [venue, setVenue] = useState("");
  const [category, setCategory] = useState("concert");
  const [dateTime, setDateTime] = useState("");
  const [ticketPrice, setTicketPrice] = useState("");
  const [seatsAvailable, setSeatsAvailable] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (event) {
      setEventCode(event.event_code);
      setName(event.name);
      setVenue(event.venue);
      setCategory(event.category);
      setDateTime(toLocalInputValue(event.date_time));
      setTicketPrice(event.ticket_price);
      setSeatsAvailable(String(event.seats_available));
    } else {
      setEventCode("");
      setName("");
      setVenue("");
      setCategory("concert");
      setDateTime("");
      setTicketPrice("");
      setSeatsAvailable("");
    }
  }, [open, event]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const seatsNum = Number.parseInt(seatsAvailable, 10);
    if (Number.isNaN(seatsNum) || seatsNum < 0) {
      setError("Seats available must be 0 or greater.");
      return;
    }

    const parsedDate = new Date(dateTime);
    if (Number.isNaN(parsedDate.getTime())) {
      setError("Please enter a valid date and time.");
      return;
    }

    const payload: EventInput = {
      event_code: eventCode.trim(),
      name: name.trim(),
      venue: venue.trim(),
      category,
      date_time: parsedDate.toISOString(),
      ticket_price: ticketPrice.trim(),
      seats_available: seatsNum,
    };

    setSubmitting(true);
    try {
      const saved = event
        ? await eventsApi.update(event.id, payload)
        : await eventsApi.create(payload);
      toast.success(isEdit ? `Updated ${saved.name}` : `Created ${saved.name}`);
      onSaved(saved, isEdit);
      onOpenChange(false);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Could not save event."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Event" : "New Event"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update schedule, venue, pricing, or capacity."
              : "Publish a new event to the box office schedule."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              {error}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="admin-event-code">Event code</Label>
              <Input
                id="admin-event-code"
                value={eventCode}
                onChange={(e) => setEventCode(e.target.value)}
                placeholder="CONF-2026"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="admin-event-category">Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger id="admin-event-category" aria-label="Category">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat} className="capitalize">
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="admin-event-name">Event name</Label>
            <Input
              id="admin-event-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="admin-event-venue">Venue</Label>
            <Input
              id="admin-event-venue"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              required
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5 sm:col-span-1">
              <Label htmlFor="admin-event-datetime">Date &amp; time</Label>
              <Input
                id="admin-event-datetime"
                type="datetime-local"
                value={dateTime}
                onChange={(e) => setDateTime(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="admin-event-price">Ticket price</Label>
              <Input
                id="admin-event-price"
                type="number"
                min="0"
                step="0.01"
                value={ticketPrice}
                onChange={(e) => setTicketPrice(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="admin-event-seats">Seats available</Label>
              <Input
                id="admin-event-seats"
                type="number"
                min="0"
                step="1"
                value={seatsAvailable}
                onChange={(e) => setSeatsAvailable(e.target.value)}
                required
              />
            </div>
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
              {submitting
                ? "Saving..."
                : isEdit
                  ? "Save changes"
                  : "Create event"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
