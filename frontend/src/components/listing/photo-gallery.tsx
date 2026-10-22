"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight, Images } from "lucide-react";
import type { Photo } from "@/lib/api/types";
import { PHOTO_KIND_LABEL } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { ListingImage } from "./listing-image";

export function PhotoGallery({ photos, title }: { photos: Photo[]; title: string }) {
  const ready = React.useMemo(() => photos.filter((p) => p.status === "READY").sort((a, b) => a.position - b.position), [photos]);
  const [open, setOpen] = React.useState(false);
  const [index, setIndex] = React.useState(0);

  const show = (i: number) => {
    setIndex(i);
    setOpen(true);
  };
  const step = (d: number) => setIndex((i) => (i + d + ready.length) % ready.length);

  if (!ready.length) return <ListingImage alt={`No photos yet for ${title}`} className="aspect-[16/10] w-full rounded-lg" />;

  return (
    <>
      <div className="grid gap-2 md:h-[440px] md:grid-cols-[2fr_1fr] md:grid-rows-2">
        <button
          type="button"
          onClick={() => show(0)}
          className="relative aspect-[16/10] overflow-hidden rounded-lg focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none md:row-span-2 md:aspect-auto md:h-full"
        >
          <ListingImage src={ready[0].url} alt={ready[0].altText} fill priority sizes="(min-width: 768px) 60vw, 100vw" />
        </button>
        {ready.slice(1, 3).map((p, i) => (
          <button
            key={p.id}
            type="button"
            onClick={() => show(i + 1)}
            className="relative hidden overflow-hidden rounded-lg focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none md:block md:h-full"
          >
            <ListingImage src={p.url} alt={p.altText} fill sizes="30vw" />
            {i === 1 && ready.length > 3 ? (
              <span className="absolute inset-0 flex items-center justify-center bg-slate-950/50 font-semibold text-white">+{ready.length - 3} more</span>
            ) : null}
          </button>
        ))}
      </div>
      <Button variant="outline" size="sm" className="mt-2" onClick={() => show(0)}>
        <Images /> See all {ready.length} photos
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-4xl" onKeyDown={(e) => {
          if (e.key === "ArrowRight") step(1);
          if (e.key === "ArrowLeft") step(-1);
        }}>
          <DialogTitle className="text-lg">{PHOTO_KIND_LABEL[ready[index].kind]}</DialogTitle>
          <DialogDescription>
            Photo {index + 1} of {ready.length}: {ready[index].altText}
          </DialogDescription>
          <div className="relative aspect-[16/10] overflow-hidden rounded-lg bg-muted">
            <ListingImage src={ready[index].url} alt={ready[index].altText} fill sizes="90vw" className="object-contain" />
          </div>
          <div className="flex justify-between">
            <Button variant="outline" onClick={() => step(-1)}>
              <ChevronLeft /> Previous
            </Button>
            <Button variant="outline" onClick={() => step(1)}>
              Next <ChevronRight />
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
