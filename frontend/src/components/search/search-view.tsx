"use client";

import * as React from "react";
import { List, Map as MapIcon, SlidersHorizontal } from "lucide-react";
import { useSearch, useUniversities } from "@/hooks/use-api";
import { pluralize } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { SearchSort } from "@/lib/api/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { CampusMap } from "@/components/map/campus-map";
import { ListingCard, ListingCardSkeleton } from "@/components/listing/listing-card";
import { TrustBadge } from "@/components/listing/badges";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { PaginationControls } from "@/components/shared/pagination-controls";
import { UniversityPicker } from "@/components/shared/university-picker";
import { UniversityList } from "@/components/landing/university-list";
import { FiltersPanel } from "./filters-panel";
import { useSearchFilters, type SearchFilters } from "./use-search-filters";

const SORT_LABEL: Record<SearchSort, string> = {
  "distance,asc": "Nearest first",
  "rent,asc": "Lowest rent",
  "rent,desc": "Highest rent",
  "rating,desc": "Best rated",
  "publishedAt,desc": "Newest",
};

export function SearchView() {
  const { filters, setFilters, clearFilters, activeCount, apiParams } = useSearchFilters();
  const universities = useUniversities();
  const search = useSearch(apiParams);
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [mobileView, setMobileView] = React.useState<"list" | "map">("list");
  const university = universities.data?.find((u) => u.id === filters.universityId);

  if (!filters.universityId) {
    return (
      <div className="container-page space-y-8 py-10">
        <div className="max-w-xl space-y-3">
          <h1 className="type-h1">Find rooms near campus</h1>
          <p className="text-muted-foreground">Pick your university to see every room within 2km, nearest first.</p>
          <UniversityPicker universities={universities.data} value={undefined} onChange={(id) => setFilters({ universityId: id })} size="lg" />
        </div>
        {universities.data ? <UniversityList universities={universities.data} /> : <Skeleton className="h-40" />}
      </div>
    );
  }

  const data = search.data;
  const items = data?.items ?? [];

  return (
    <div className="flex flex-1 flex-col">
      {/* Toolbar */}
      <div className="sticky top-16 z-30 border-b bg-background/95 backdrop-blur">
        <div className="container-page flex flex-wrap items-center gap-2 py-3">
          <div className="w-full sm:w-80">
            <UniversityPicker universities={universities.data} value={filters.universityId} onChange={(id) => setFilters({ universityId: id })} />
          </div>
          <FiltersSheet filters={filters} activeCount={activeCount} onApply={(d) => setFilters(d)} onClear={clearFilters} />
          <Select value={filters.sort} onValueChange={(v) => setFilters({ sort: v as SearchSort })}>
            <SelectTrigger className="w-auto min-w-40" aria-label="Sort results">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(SORT_LABEL).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <div className="ml-auto flex rounded-md border p-0.5 lg:hidden" role="group" aria-label="View">
            <Button size="sm" variant={mobileView === "list" ? "secondary" : "ghost"} aria-pressed={mobileView === "list"} onClick={() => setMobileView("list")}>
              <List /> List
            </Button>
            <Button size="sm" variant={mobileView === "map" ? "secondary" : "ghost"} aria-pressed={mobileView === "map"} onClick={() => setMobileView("map")}>
              <MapIcon /> Map
            </Button>
          </div>
        </div>
      </div>

      <div className="container-page grid flex-1 gap-6 py-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)]">
        {/* Results list: the accessible equivalent of the map */}
        <section aria-labelledby="results-heading" className={cn("space-y-4", mobileView === "map" && "hidden lg:block")}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h1 id="results-heading" className="type-h3" aria-live="polite">
              {data ? (
                <>
                  {pluralize(data.totalItems, "room")} within {data.radiusM / 1000}km of {data.university.name}
                </>
              ) : (
                <Skeleton className="h-7 w-72" />
              )}
            </h1>
            <TrustBadge />
          </div>

          {search.error ? (
            <ErrorState error={search.error} onRetry={() => search.refetch()} />
          ) : search.isPending ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {Array.from({ length: 6 }, (_, i) => (
                <ListingCardSkeleton key={i} />
              ))}
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              title={activeCount ? "No rooms match these filters" : "No rooms within 2km yet"}
              description={
                activeCount
                  ? "Try a wider rent range or fewer must-haves."
                  : "Landlords near this campus are still joining. Check back soon, or try a nearby university."
              }
              action={
                activeCount ? (
                  <Button variant="outline" onClick={clearFilters}>
                    Clear filters
                  </Button>
                ) : null
              }
            />
          ) : (
            <>
              <ul className={cn("grid gap-4 sm:grid-cols-2 transition-opacity", search.isPlaceholderData && "opacity-60")}>
                {items.map((item, i) => (
                  <li key={item.listingId}>
                    <ListingCard
                      item={item}
                      selected={selectedId === item.listingId}
                      onHover={setSelectedId}
                      universityName={data?.university.name}
                      priority={i < 2}
                    />
                  </li>
                ))}
              </ul>
              <PaginationControls
                page={filters.page}
                totalPages={data?.totalPages ?? 1}
                totalItems={data?.totalItems}
                label="rooms"
                onPageChange={(page) => {
                  setFilters({ page }, { resetPage: false });
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              />
            </>
          )}
        </section>

        {/* Map */}
        <aside className={cn("lg:sticky lg:top-36 lg:h-[calc(100dvh-10rem)]", mobileView === "list" && "hidden lg:block")} aria-label="Map of results">
          {data || university ? (
            <CampusMap
              center={(data?.university ?? university)!.location}
              centerLabel={(data?.university ?? university)!.name}
              pins={items.map((i) => ({ id: i.listingId, location: i.location, label: i.title }))}
              selectedId={selectedId}
              onSelect={setSelectedId}
              className="h-[60dvh] lg:h-full"
              ariaLabel={`Map of ${items.length} rooms within 2km of ${(data?.university ?? university)!.name}. The list shows the same rooms.`}
            />
          ) : (
            <Skeleton className="h-[60dvh] lg:h-full" />
          )}
          {mobileView === "map" && selectedId ? <SelectedPreview id={selectedId} items={items} universityName={data?.university.name} /> : null}
        </aside>
      </div>
    </div>
  );
}

function SelectedPreview({ id, items, universityName }: { id: string; items: Parameters<typeof ListingCard>[0]["item"][]; universityName?: string }) {
  const item = items.find((i) => i.listingId === id);
  if (!item) return null;
  return (
    <div className="mt-4 lg:hidden">
      <ListingCard item={item} universityName={universityName} />
    </div>
  );
}

function FiltersSheet({
  filters,
  activeCount,
  onApply,
  onClear,
}: {
  filters: SearchFilters;
  activeCount: number;
  onApply: (d: SearchFilters) => void;
  onClear: () => void;
}) {
  const [open, setOpen] = React.useState(false);
  const [draft, setDraft] = React.useState(filters);
  return (
    <Sheet
      open={open}
      onOpenChange={(o) => {
        if (o) setDraft(filters);
        setOpen(o);
      }}
    >
      <SheetTrigger asChild>
        <Button variant="outline">
          <SlidersHorizontal strokeWidth={1.5} /> Filters
          {activeCount ? <Badge className="ml-1">{activeCount}</Badge> : null}
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Filters</SheetTitle>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto px-4">
          <FiltersPanel draft={draft} onChange={setDraft} />
        </div>
        <SheetFooter className="flex-row border-t">
          <Button
            variant="ghost"
            className="flex-1"
            onClick={() => {
              onClear();
              setOpen(false);
            }}
          >
            Clear all
          </Button>
          <Button
            className="flex-1"
            onClick={() => {
              onApply(draft);
              setOpen(false);
            }}
          >
            Show rooms
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
