import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { SearchView } from "@/components/search/search-view";

export const metadata: Metadata = {
  title: "Find rooms near campus",
  description: "Every boarding room within 2km of your university, nearest first.",
};

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="container-page space-y-4 py-10">
          <Skeleton className="h-11 w-80" />
          <Skeleton className="h-96" />
        </div>
      }
    >
      <SearchView />
    </Suspense>
  );
}
