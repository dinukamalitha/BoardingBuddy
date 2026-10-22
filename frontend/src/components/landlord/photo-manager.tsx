"use client";

import * as React from "react";
import { ArrowDown, ArrowUp, CheckCircle2, Circle, ImagePlus, Loader2, Star, Trash, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { PHOTO_KINDS, type Listing, type Photo, type PhotoKind } from "@/lib/api/types";
import { ApiError, errorMessage } from "@/lib/api/client";
import { PHOTO_KIND_LABEL } from "@/lib/format";
import { PHOTO_LIMITS } from "@/lib/validation";
import { usePhotoMutations } from "@/hooks/use-api";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ListingImage } from "@/components/listing/listing-image";
import { EmptyState } from "@/components/shared/empty-state";

const RECOMMENDED: PhotoKind[] = ["ROOM", "BATHROOM", "KITCHEN_DINING", "EXTERIOR"];
const defaultAlt = (kind: PhotoKind, title: string) => `${PHOTO_KIND_LABEL[kind]} at ${title}`.slice(0, 200);

/** Presigned uploads: bytes go straight to storage, never through our backend. */
export function PhotoManager({ listing }: { listing: Listing }) {
  const { upload, update, reorder, remove } = usePhotoMutations(listing.id);
  const photos = React.useMemo(() => [...listing.photos].sort((a, b) => a.position - b.position), [listing.photos]);
  const ready = photos.filter((p) => p.status === "READY");
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [pending, setPending] = React.useState<{ file: File; preview: string } | null>(null);

  const pick = (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    if (!(PHOTO_LIMITS.types as readonly string[]).includes(file.type)) return toast.error("Use a JPEG, PNG or WebP photo.");
    if (file.size > PHOTO_LIMITS.maxBytes) return toast.error("This photo is over 10 MB. Resize it or pick a smaller one.");
    if (photos.length >= PHOTO_LIMITS.maxCount) return toast.error("You've reached 15 photos. Remove one to add another.");
    setPending({ file, preview: URL.createObjectURL(file) });
  };

  const move = (index: number, dir: -1 | 1) => {
    const ids = photos.map((p) => p.id);
    const [id] = ids.splice(index, 1);
    ids.splice(index + dir, 0, id);
    reorder.mutate(ids);
  };

  const missingKinds = RECOMMENDED.filter((k) => !ready.some((p) => p.kind === k));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Photos</CardTitle>
        <CardDescription>
          Add at least {PHOTO_LIMITS.minToPublish} daylight photos, shot wide from a corner. The first photo is the cover. Up to {PHOTO_LIMITS.maxCount}.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <ul className="flex flex-wrap gap-2" aria-label="Recommended photos">
          {RECOMMENDED.map((k) => {
            const done = !missingKinds.includes(k);
            return (
              <li key={k}>
                <Badge variant={done ? "success" : "muted"} className="text-sm">
                  {done ? <CheckCircle2 aria-hidden /> : <Circle aria-hidden />}
                  {PHOTO_KIND_LABEL[k]}
                  <span className="sr-only">{done ? " added" : " missing"}</span>
                </Badge>
              </li>
            );
          })}
          <li className="ml-auto text-sm text-muted-foreground tabular-nums">
            {ready.length} of {PHOTO_LIMITS.maxCount}
          </li>
        </ul>

        {photos.length === 0 ? (
          <EmptyState
            title="No photos yet"
            description="Start with the room itself, then the bathroom, kitchen or dining area, and the building outside."
            action={
              <Button onClick={() => inputRef.current?.click()}>
                <ImagePlus /> Add a photo
              </Button>
            }
          />
        ) : (
          <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {photos.map((photo, i) => (
              <PhotoTile
                key={`${photo.id}-${photo.altText}`}
                photo={photo}
                index={i}
                count={photos.length}
                onMove={move}
                onRemove={() => remove.mutate(photo.id, { onSuccess: () => toast.success("Photo removed") })}
                onUpdate={(patch) => update.mutate({ photoId: photo.id, patch }, { onSuccess: () => toast.success("Photo updated") })}
              />
            ))}
          </ol>
        )}

        <input
          ref={inputRef}
          type="file"
          accept={PHOTO_LIMITS.types.join(",")}
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          onChange={(e) => {
            pick(e.target.files);
            e.target.value = "";
          }}
        />
        {photos.length > 0 && photos.length < PHOTO_LIMITS.maxCount ? (
          <Button variant="outline" onClick={() => inputRef.current?.click()}>
            <ImagePlus /> Add a photo
          </Button>
        ) : null}
      </CardContent>

      <UploadDialog
        key={pending?.preview ?? "none"}
        pending={pending}
        suggestedKind={missingKinds[0] ?? "OTHER"}
        title={listing.title}
        uploading={upload.isPending}
        onCancel={() => {
          if (pending) URL.revokeObjectURL(pending.preview);
          setPending(null);
        }}
        onUpload={async (kind, altText) => {
          if (!pending) return;
          try {
            await upload.mutateAsync({ file: pending.file, kind, altText });
            toast.success("Photo added");
            URL.revokeObjectURL(pending.preview);
            setPending(null);
          } catch (error) {
            toast.error(error instanceof ApiError ? errorMessage(error) : (error as Error).message);
          }
        }}
      />
    </Card>
  );
}

function PhotoTile({
  photo,
  index,
  count,
  onMove,
  onRemove,
  onUpdate,
}: {
  photo: Photo;
  index: number;
  count: number;
  onMove: (i: number, dir: -1 | 1) => void;
  onRemove: () => void;
  onUpdate: (patch: { kind?: PhotoKind; altText?: string }) => void;
}) {
  const [alt, setAlt] = React.useState(photo.altText);
  const altInvalid = alt.trim().length < 5;

  return (
    <li className={cn("overflow-hidden rounded-lg border bg-card shadow-sm", index === 0 && "ring-2 ring-primary")}>
      <div className="relative aspect-[16/10] bg-muted">
        {photo.status === "READY" ? (
          <ListingImage src={photo.url} alt={photo.altText} fill sizes="(min-width: 1024px) 30vw, 50vw" />
        ) : photo.status === "UPLOADING" ? (
          <div className="flex size-full items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-5 animate-spin" aria-hidden /> Uploading…
          </div>
        ) : (
          <div className="flex size-full items-center justify-center gap-2 text-sm text-destructive">
            <TriangleAlert className="size-5" aria-hidden /> Upload failed. Remove and try again.
          </div>
        )}
        {index === 0 ? (
          <Badge className="absolute top-2 left-2">
            <Star aria-hidden /> Cover
          </Badge>
        ) : null}
      </div>
      <div className="space-y-3 p-3">
        <Select value={photo.kind} onValueChange={(v) => onUpdate({ kind: v as PhotoKind })}>
          <SelectTrigger size="sm" aria-label={`Photo ${index + 1} type`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PHOTO_KINDS.map((k) => (
              <SelectItem key={k} value={k}>
                {PHOTO_KIND_LABEL[k]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="grid gap-1">
          <Label htmlFor={`alt-${photo.id}`} className="text-xs">
            Description for screen readers
          </Label>
          <Input
            id={`alt-${photo.id}`}
            value={alt}
            maxLength={200}
            aria-invalid={altInvalid}
            onChange={(e) => setAlt(e.target.value)}
            onBlur={() => !altInvalid && alt !== photo.altText && onUpdate({ altText: alt.trim() })}
            className="h-9"
          />
          {altInvalid ? <p className="text-xs text-destructive">Use at least 5 characters.</p> : null}
        </div>
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon-sm" disabled={index === 0} onClick={() => onMove(index, -1)} aria-label="Move earlier">
            <ArrowUp />
          </Button>
          <Button variant="ghost" size="icon-sm" disabled={index === count - 1} onClick={() => onMove(index, 1)} aria-label="Move later">
            <ArrowDown />
          </Button>
          <span className="flex-1" />
          <Button variant="ghost" size="sm" className="text-destructive" onClick={onRemove}>
            <Trash /> Remove
          </Button>
        </div>
      </div>
    </li>
  );
}

function UploadDialog({
  pending,
  suggestedKind,
  title,
  uploading,
  onCancel,
  onUpload,
}: {
  pending: { file: File; preview: string } | null;
  suggestedKind: PhotoKind;
  title: string;
  uploading: boolean;
  onCancel: () => void;
  onUpload: (kind: PhotoKind, altText: string) => void;
}) {
  const [kind, setKind] = React.useState<PhotoKind>(suggestedKind);
  const [alt, setAlt] = React.useState(defaultAlt(suggestedKind, title));
  const [altTouched, setAltTouched] = React.useState(false);

  const invalid = alt.trim().length < 5;

  return (
    <Dialog open={!!pending} onOpenChange={(o) => !o && !uploading && onCancel()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add photo</DialogTitle>
          <DialogDescription>Tell students what they&apos;re looking at.</DialogDescription>
        </DialogHeader>
        {pending ? (
          // eslint-disable-next-line @next/next/no-img-element -- local blob preview
          <img src={pending.preview} alt="Preview of the selected photo" className="aspect-[16/10] w-full rounded-lg object-cover" />
        ) : null}
        <div className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="photo-kind">What does it show?</Label>
            <Select
              value={kind}
              onValueChange={(v) => {
                setKind(v as PhotoKind);
                if (!altTouched) setAlt(defaultAlt(v as PhotoKind, title));
              }}
            >
              <SelectTrigger id="photo-kind">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PHOTO_KINDS.map((k) => (
                  <SelectItem key={k} value={k}>
                    {PHOTO_KIND_LABEL[k]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="photo-alt">Short description</Label>
            <Input
              id="photo-alt"
              value={alt}
              maxLength={200}
              aria-invalid={invalid}
              onChange={(e) => {
                setAlt(e.target.value);
                setAltTouched(true);
              }}
            />
            <p className={cn("text-sm", invalid ? "text-destructive" : "text-muted-foreground")}>
              {invalid ? "Use at least 5 characters." : "e.g. “Single bed by a window with a study desk”"}
            </p>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onCancel} disabled={uploading}>
            Cancel
          </Button>
          <Button onClick={() => onUpload(kind, alt.trim())} disabled={uploading || invalid}>
            {uploading ? <Loader2 className="animate-spin" /> : null}
            Upload photo
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
