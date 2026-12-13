import { Pencil, Plus, TicketPlus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { AddSeatsDialog } from "@/components/AddSeatsDialog";
import { AdminEventFormDialog } from "@/components/AdminEventFormDialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ApiError, eventsApi } from "@/lib/api";
import { formatCurrency, formatEventDateParts } from "@/lib/format";
import type { EventItem } from "@/types/api";

export function AdminPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [seatsEvent, setSeatsEvent] = useState<EventItem | null>(null);
  const [deletingEvent, setDeletingEvent] = useState<EventItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await eventsApi.list();
      setEvents(data);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Unable to load events."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  const handleSaved = (saved: EventItem, isEdit: boolean) => {
    setEvents((prev) =>
      isEdit ? prev.map((item) => (item.id === saved.id ? saved : item)) : [saved, ...prev]
    );
  };

  const handleSeatsUpdated = (updated: EventItem) => {
    setEvents((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
  };

  const handleConfirmDelete = async () => {
    if (!deletingEvent) return;
    setDeleting(true);
    try {
      await eventsApi.remove(deletingEvent.id);
      setEvents((prev) => prev.filter((item) => item.id !== deletingEvent.id));
      toast.success(`Deleted ${deletingEvent.name}`);
      setDeletingEvent(null);
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Could not delete event."
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-col justify-between gap-4 border-b border-border pb-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">
            Admin Controls
          </p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">Box Office</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Create events, update details, manage seat releases, or cancel listings.
          </p>
        </div>
        <Button
          onClick={() => {
            setEditingEvent(null);
            setFormOpen(true);
          }}
          className="gap-1.5 self-start sm:self-auto"
        >
          <Plus className="size-4" aria-hidden="true" />
          New event
        </Button>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-6 rounded-md border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, idx) => (
            <Skeleton key={idx} className="h-14 rounded-lg" />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center">
          <p className="text-base font-medium text-foreground">
            No upcoming events in the schedule.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Event</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Seats</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {events.map((event) => (
                <TableRow key={event.id}>
                  <TableCell className="font-mono text-xs">
                    {event.event_code}
                  </TableCell>
                  <TableCell>
                    <p className="font-medium text-foreground">{event.name}</p>
                    <p className="text-xs text-muted-foreground">{event.venue}</p>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="capitalize">
                      {event.category}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatEventDateParts(event.date_time).fullDateTime}
                  </TableCell>
                  <TableCell className="font-medium">
                    {formatCurrency(event.ticket_price)}
                  </TableCell>
                  <TableCell>{event.seats_available}</TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-1">
                      <Button
                        variant="outline"
                        size="icon"
                        aria-label={`Add seats for ${event.name}`}
                        onClick={() => setSeatsEvent(event)}
                      >
                        <TicketPlus className="size-4" aria-hidden="true" />
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        aria-label={`Edit ${event.name}`}
                        onClick={() => {
                          setEditingEvent(event);
                          setFormOpen(true);
                        }}
                      >
                        <Pencil className="size-4" aria-hidden="true" />
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        aria-label={`Delete ${event.name}`}
                        onClick={() => setDeletingEvent(event)}
                      >
                        <Trash2 className="size-4 text-destructive" aria-hidden="true" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <AdminEventFormDialog
        event={editingEvent}
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) setEditingEvent(null);
        }}
        onSaved={handleSaved}
      />

      <AddSeatsDialog
        event={seatsEvent}
        open={Boolean(seatsEvent)}
        onOpenChange={(open) => {
          if (!open) setSeatsEvent(null);
        }}
        onUpdated={handleSeatsUpdated}
      />

      <AlertDialog
        open={Boolean(deletingEvent)}
        onOpenChange={(open) => {
          if (!open && !deleting) setDeletingEvent(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete event?</AlertDialogTitle>
            <AlertDialogDescription>
              {deletingEvent
                ? `This permanently removes ${deletingEvent.name} (${deletingEvent.event_code}) and any associated bookings.`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Keep event</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                void handleConfirmDelete();
              }}
              disabled={deleting}
            >
              {deleting ? "Deleting..." : "Yes, delete event"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
