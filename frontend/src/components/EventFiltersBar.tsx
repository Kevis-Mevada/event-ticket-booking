import { RotateCcw, Search } from "lucide-react";
import type { FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { EventSearchParams } from "@/types/api";

interface EventFiltersBarProps {
  filters: EventSearchParams;
  onChange: (next: EventSearchParams) => void;
  onSearch: () => void;
  onReset: () => void;
  loading?: boolean;
}

const CATEGORIES = ["concert", "conference", "sports", "theatre"];

export function EventFiltersBar({
  filters,
  onChange,
  onSearch,
  onReset,
  loading,
}: EventFiltersBarProps) {
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    onSearch();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mb-6 rounded-xl border border-border bg-card p-4 shadow-xs sm:p-5"
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1.5">
          <Label htmlFor="filter-name">Event name</Label>
          <Input
            id="filter-name"
            placeholder="Search by title..."
            value={filters.name ?? ""}
            onChange={(e) => onChange({ ...filters, name: e.target.value })}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="filter-venue">Venue</Label>
          <Input
            id="filter-venue"
            placeholder="Hall, arena, city..."
            value={filters.venue ?? ""}
            onChange={(e) => onChange({ ...filters, venue: e.target.value })}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="filter-category">Category</Label>
          <Select
            value={filters.category || "all"}
            onValueChange={(value) =>
              onChange({
                ...filters,
                category: value === "all" ? "" : value,
              })
            }
          >
            <SelectTrigger id="filter-category" aria-label="Category">
              <SelectValue placeholder="All categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {CATEGORIES.map((cat) => (
                <SelectItem key={cat} value={cat} className="capitalize">
                  {cat}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1.5">
            <Label htmlFor="filter-min-price">Min price</Label>
            <Input
              id="filter-min-price"
              type="number"
              min="0"
              step="0.01"
              placeholder="0"
              value={filters.min_price ?? ""}
              onChange={(e) =>
                onChange({ ...filters, min_price: e.target.value })
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="filter-max-price">Max price</Label>
            <Input
              id="filter-max-price"
              type="number"
              min="0"
              step="0.01"
              placeholder="Any"
              value={filters.max_price ?? ""}
              onChange={(e) =>
                onChange({ ...filters, max_price: e.target.value })
              }
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="filter-date-from">From date</Label>
          <Input
            id="filter-date-from"
            type="date"
            value={filters.date_from ?? ""}
            onChange={(e) =>
              onChange({ ...filters, date_from: e.target.value })
            }
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="filter-date-to">To date</Label>
          <Input
            id="filter-date-to"
            type="date"
            value={filters.date_to ?? ""}
            onChange={(e) => onChange({ ...filters, date_to: e.target.value })}
          />
        </div>

        <div className="flex items-end gap-2 sm:col-span-2">
          <Button type="submit" disabled={loading} className="gap-1.5">
            <Search className="size-4" aria-hidden="true" />
            Search
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={onReset}
            disabled={loading}
            className="gap-1.5"
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            Reset
          </Button>
        </div>
      </div>
    </form>
  );
}
