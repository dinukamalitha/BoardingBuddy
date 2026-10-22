"use client";

import { useUniversities } from "@/hooks/use-api";
import { UniversityList } from "./university-list";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/shared/error-state";

/** Client fallback when the server couldn't reach the gateway. */
export function UniversitiesClient() {
  const { data, error, refetch, isPending } = useUniversities();
  if (isPending) return <Skeleton className="h-40" />;
  if (error) return <ErrorState error={error} onRetry={() => refetch()} />;
  return <UniversityList universities={data} />;
}
