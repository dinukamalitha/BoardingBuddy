import Link from "next/link";
import { MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-4 py-20 text-center">
      <MapPin className="size-12 text-primary" strokeWidth={1.5} aria-hidden />
      <h1 className="type-h1">We couldn&apos;t find that page</h1>
      <p className="max-w-md text-muted-foreground">It may have moved, or the room is no longer listed.</p>
      <Button asChild>
        <Link href="/">Go to the home page</Link>
      </Button>
    </main>
  );
}
