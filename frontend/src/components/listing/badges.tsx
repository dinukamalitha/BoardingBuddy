import { BadgeCheck, CircleDashed, Clock, EyeOff, FileEdit, ShieldAlert, ShieldCheck, Sparkles, XCircle, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { ListingStatus, ReviewStatus } from "@/lib/api/types";

/** ShieldCheck + "Reviews checked" in success green. */
export function TrustBadge({ className, label = "Reviews checked" }: { className?: string; label?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-sm font-medium text-success", className)}>
      <ShieldCheck className="size-4" strokeWidth={1.5} aria-hidden />
      {label}
    </span>
  );
}

export function VerifiedLandlordBadge({ className }: { className?: string }) {
  return (
    <Badge variant="success" className={className}>
      <BadgeCheck aria-hidden />
      Verified landlord
    </Badge>
  );
}

/** Amber "New" badge for listings published under 7 days ago. */
export function NewBadge({ className }: { className?: string }) {
  return (
    <Badge variant="amber" className={className}>
      <Sparkles aria-hidden />
      New
    </Badge>
  );
}

const LISTING_STATUS = {
  DRAFT: { label: "Draft", variant: "muted", icon: FileEdit },
  ACTIVE: { label: "Live", variant: "success", icon: CheckCircle2 },
  INACTIVE: { label: "Hidden", variant: "outline", icon: EyeOff },
} as const;

export function ListingStatusBadge({ status }: { status: ListingStatus }) {
  const s = LISTING_STATUS[status];
  return (
    <Badge variant={s.variant}>
      <s.icon aria-hidden />
      {s.label}
    </Badge>
  );
}

/**
 * Review states. Status is never colour alone: each pairs an icon with a word.
 * Students see "Being checked" for pending; admins see "Flagged" with warning.
 */
const REVIEW_STATUS = {
  PENDING: { label: "Being checked", variant: "muted", icon: Clock },
  APPROVED: { label: "Live", variant: "success", icon: ShieldCheck },
  FLAGGED: { label: "Needs a closer look", variant: "warning", icon: ShieldAlert },
  REJECTED: { label: "Not published", variant: "destructive", icon: XCircle },
} as const;

export function ReviewStatusBadge({ status, admin = false }: { status: ReviewStatus; admin?: boolean }) {
  const s = REVIEW_STATUS[status];
  return (
    <Badge variant={s.variant}>
      <s.icon aria-hidden />
      {admin && status === "FLAGGED" ? "Flagged" : admin && status === "REJECTED" ? "Rejected" : s.label}
    </Badge>
  );
}

export function DraftHint() {
  return (
    <span className="inline-flex items-center gap-1 text-sm text-muted-foreground">
      <CircleDashed className="size-4" aria-hidden /> Not visible to students
    </span>
  );
}
