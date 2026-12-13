import { Calendar, MapPin, Ticket } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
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
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ApiError, bookingsApi } from "@/lib/api";
import {
  formatCurrency,
  formatEventDateParts,
  isEventStarted,
} from "@/lib/format";
import type { BookingItem } from "@/types/api";

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingCancel, setPendingCancel] = useState<BookingItem | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [statusFilter, setStatusFilter] = useState<"all" | "confirmed" | "cancelled">("all");

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await bookingsApi.myBookings();
      setBookings(data);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Unable to load your bookings."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const handleConfirmCancel = async () => {
    if (!pendingCancel) return;
    setCancelling(true);
    try {
      const updated = await bookingsApi.cancel(pendingCancel.id);
      setBookings((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      toast.success(`Cancelled booking for ${pendingCancel.event.name}`);
      setPendingCancel(null);
    } catch (err) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : "Could not cancel this booking."
      );
    } finally {
      setCancelling(false);
    }
  };

  return (
    <section className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="mb-6 border-b border-border pb-5">
        <p className="text-xs font-semibold uppercase tracking-widest text-primary">
          Ticket Wallet
        </p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">My Bookings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Review confirmed passes and cancel upcoming bookings before doors open.
        </p>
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
        <div aria-label="Loading bookings" className="space-y-4">
          {Array.from({ length: 3 }).map((_, idx) => (
            <Skeleton key={idx} className="h-32 rounded-xl" />
          ))}
        </div>
      ) : bookings.length === 0 && !error ? (
        <div className="rounded-xl border border-dashed border-border bg-card p-10 text-center">
          <p className="text-base font-medium text-foreground">
            You have no bookings yet.
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Explore upcoming events to reserve your first tickets.
          </p>
          <Button asChild className="mt-4">
            <Link to="/">Browse events</Link>
          </Button>
        </div>
      ) : (
        <>
          <Tabs
            value={statusFilter}
            onValueChange={(val) =>
              setStatusFilter(val as "all" | "confirmed" | "cancelled")
            }
            className="mb-5"
          >
            <TabsList>
              <TabsTrigger value="all">All ({bookings.length})</TabsTrigger>
              <TabsTrigger value="confirmed">
                Confirmed ({bookings.filter((b) => b.status === "confirmed").length})
              </TabsTrigger>
              <TabsTrigger value="cancelled">
                Cancelled ({bookings.filter((b) => b.status === "cancelled").length})
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="space-y-4">
            {bookings
              .filter((b) => statusFilter === "all" || b.status === statusFilter)
              .map((booking) => {
                const started = isEventStarted(booking.event.date_time);
                const canCancel = booking.status === "confirmed" && !started;
                const { fullDateTime } = formatEventDateParts(
                  booking.event.date_time
                );

                return (
                  <Card
                    key={booking.id}
                    className="relative flex flex-col justify-between gap-4 overflow-hidden border-border bg-card p-5 transition-colors hover:border-primary/35 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge
                          variant={
                            booking.status === "confirmed" ? "default" : "secondary"
                          }
                          className="capitalize"
                        >
                          {booking.status}
                        </Badge>
                        <span className="font-mono text-xs text-muted-foreground">
                          {booking.event.event_code}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          #{booking.id}
                        </span>
                      </div>
                      <h2 className="text-lg font-semibold text-foreground">
                        {booking.event.name}
                      </h2>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="size-3.5 text-primary" aria-hidden="true" />
                          {booking.event.venue}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="size-3.5 text-primary" aria-hidden="true" />
                          {fullDateTime}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Ticket className="size-3.5 text-primary" aria-hidden="true" />
                          {booking.tickets} ticket{booking.tickets === 1 ? "" : "s"}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-4 border-t border-dashed border-border pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:border-l sm:pl-5 sm:pt-0">
                      <div className="text-left sm:text-right">
                        <p className="text-xs text-muted-foreground">Total paid</p>
                        <p className="text-lg font-bold text-foreground">
                          {formatCurrency(booking.total_price)}
                        </p>
                      </div>
                      {canCancel && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setPendingCancel(booking)}
                        >
                          Cancel booking
                        </Button>
                      )}
                    </div>
                  </Card>
                );
              })}
          </div>
        </>
      )}

      <AlertDialog
        open={Boolean(pendingCancel)}
        onOpenChange={(open) => {
          if (!open && !cancelling) setPendingCancel(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel this booking?</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingCancel
                ? `This releases ${pendingCancel.tickets} ticket(s) for ${pendingCancel.event.name} back to the box office.`
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={cancelling}>
              Keep tickets
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                void handleConfirmCancel();
              }}
              disabled={cancelling}
            >
              {cancelling ? "Cancelling..." : "Yes, cancel booking"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
