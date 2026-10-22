"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import type { University } from "@/lib/api/types";
import { useUniversities } from "@/hooks/use-api";
import { Button } from "@/components/ui/button";
import { UniversityPicker } from "@/components/shared/university-picker";

/** Hero input: "Which university?" + the page's single amber CTA, "Find rooms". */
export function HeroSearch({ initialUniversities }: { initialUniversities: University[] | null }) {
  const router = useRouter();
  const { data } = useUniversities();
  const universities = data ?? initialUniversities ?? undefined;
  const [universityId, setUniversityId] = React.useState<string>();
  const [error, setError] = React.useState(false);

  return (
    <form
      className="flex w-full max-w-xl flex-col gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!universityId) {
          setError(true);
          return;
        }
        router.push(`/search?universityId=${universityId}`);
      }}
    >
      <label htmlFor="hero-university" className="text-sm font-medium">
        Which university?
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <UniversityPicker
          id="hero-university"
          universities={universities}
          value={universityId}
          size="lg"
          invalid={error}
          onChange={(id) => {
            setUniversityId(id);
            setError(false);
          }}
          className="sm:flex-1"
        />
        <Button type="submit" variant="amber" size="lg">
          <Search strokeWidth={1.5} /> Find rooms
        </Button>
      </div>
      <p className="min-h-5 text-sm text-destructive" role="alert">
        {error ? "Pick your university first, then we'll show rooms within 2km." : null}
      </p>
    </form>
  );
}
