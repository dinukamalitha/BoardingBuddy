"use client";

import { AlertTriangle, RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function SiteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="container-page flex flex-1 flex-col items-center justify-center gap-4 py-20 text-center">
      <AlertTriangle className="size-12 text-warning" strokeWidth={1.5} aria-hidden />
      <h1 className="type-h1">Something went wrong</h1>
      <p className="max-w-md text-muted-foreground">Try again in a moment. If it keeps happening, let us know the reference below.</p>
      {error.digest ? <p className="font-mono text-xs text-muted-foreground">Reference: {error.digest}</p> : null}
      <Button onClick={reset}>
        <RotateCw /> Try again
      </Button>
    </div>
  );
}
