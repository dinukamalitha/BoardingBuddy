import Link from "next/link";
import { pluralize } from "@/lib/format";
import type { University } from "@/lib/api/types";

/** Logo-free list of university names with listing counts. */
export function UniversityList({ universities }: { universities: University[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {universities.map((u) => (
        <li key={u.id}>
          <Link
            href={`/search?universityId=${u.id}`}
            className="flex min-h-11 items-center justify-between gap-4 rounded-lg border bg-card p-4 shadow-sm transition-colors hover:border-primary"
          >
            <span>
              <span className="block font-semibold">{u.name}</span>
              <span className="text-sm text-muted-foreground">{u.city}</span>
            </span>
            <span className="shrink-0 rounded-full bg-secondary px-2.5 py-1 text-sm font-medium text-secondary-foreground tabular-nums">
              {pluralize(u.activeListingCount, "room")}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

