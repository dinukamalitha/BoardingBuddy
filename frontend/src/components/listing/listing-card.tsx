import Link from "next/link";
import { BadgeCheck } from "lucide-react";
import type { SearchItem } from "@/lib/api/types";
import { GENDER_POLICY_LABEL, ROOM_TYPE_LABEL } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";
import { DistanceChip } from "./distance-chip";
import { ListingImage } from "./listing-image";
import { Price } from "./price";
import { RatingSummaryInline } from "./rating";
import { NewBadge } from "./badges";

/**
 * The same five facts lead every listing everywhere:
 * photo, price, distance, rating, verification.
 */
export function ListingCard({
  item,
  selected,
  onHover,
  universityName,
  priority,
}: {
  item: SearchItem;
  selected?: boolean;
  onHover?: (id: string | null) => void;
  universityName?: string;
  priority?: boolean;
}) {
  return (
    <article
      onMouseEnter={() => onHover?.(item.listingId)}
      onMouseLeave={() => onHover?.(null)}
      onFocus={() => onHover?.(item.listingId)}
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-lg border bg-card shadow-sm transition-shadow hover:shadow-md",
        selected && "ring-2 ring-brand-amber",
      )}
    >
      <div className="relative aspect-[16/10] overflow-hidden">
        <ListingImage
          src={item.coverPhoto.url}
          alt={item.coverPhoto.altText}
          fill
          sizes="(min-width: 1280px) 25vw, (min-width: 768px) 40vw, 100vw"
          className="transition-transform duration-200 ease-out group-hover:scale-[1.02]"
          priority={priority}
        />
        {item.isNew ? <NewBadge className="absolute top-3 left-3" /> : null}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="type-h3 line-clamp-2 text-lg leading-snug md:text-h3">
          <Link
            href={`/listings/${item.listingId}`}
            className="after:absolute after:inset-0 focus-visible:outline-none after:rounded-lg focus-visible:after:ring-[3px] focus-visible:after:ring-ring/50"
          >
            {item.title}
          </Link>
        </h3>
        <Price money={item.monthlyRent} />
        <div className="flex flex-wrap items-center gap-2">
          <DistanceChip
            distanceM={item.distanceM}
            walkMinutes={item.walkMinutes}
            suffix={universityName ? `from ${universityName}` : undefined}
          />
        </div>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-1 pt-1">
          <RatingSummaryInline average={item.rating.average} count={item.rating.count} />
          {item.landlordVerified ? (
            <span className="inline-flex items-center gap-1 text-sm font-medium text-success">
              <BadgeCheck className="size-4" strokeWidth={1.5} aria-hidden /> Verified
            </span>
          ) : null}
        </div>
        <p className="text-sm text-muted-foreground">
          {ROOM_TYPE_LABEL[item.roomType]} · {GENDER_POLICY_LABEL[item.genderPolicy]}
        </p>
      </div>
    </article>
  );
}

export function ListingCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-lg border bg-card shadow-sm">
      <Skeleton className="aspect-[16/10] rounded-none" />
      <div className="space-y-3 p-4">
        <Skeleton className="h-6 w-4/5" />
        <Skeleton className="h-5 w-1/3" />
        <Skeleton className="h-7 w-2/5 rounded-full" />
        <Skeleton className="h-5 w-1/2" />
      </div>
    </div>
  );
}
