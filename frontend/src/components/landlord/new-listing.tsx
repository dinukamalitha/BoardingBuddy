"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { toast } from "sonner";
import { useCreateListing } from "@/hooks/use-api";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shared/page-header";
import { ListingForm } from "./listing-form";

export function NewListing() {
  const router = useRouter();
  const create = useCreateListing();
  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/landlord">
          <ChevronLeft /> My listings
        </Link>
      </Button>
      <PageHeader
        eyebrow="Step 1 of 2"
        title="Add a room"
        description="Save the details as a draft, then add photos and publish. Nothing is visible to students until you publish."
      />
      <ListingForm
        submitLabel="Save and add photos"
        onSubmit={async (input) => {
          const listing = await create.mutateAsync(input);
          toast.success("Draft saved. Now add a few photos.");
          router.push(`/landlord/listings/${listing.id}?tab=photos`);
        }}
      />
    </div>
  );
}
