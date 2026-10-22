import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { ManageListing } from "@/components/landlord/manage-listing";

export const metadata: Metadata = { title: "Manage listing" };

export default function ManageListingPage({ params }: PageProps<"/landlord/listings/[listingId]">) {
  return (
    <div className="container-page py-10">
      <Suspense fallback={<Skeleton className="h-[600px]" />}>
        <Loader params={params} />
      </Suspense>
    </div>
  );
}

async function Loader({ params }: Pick<PageProps<"/landlord/listings/[listingId]">, "params">) {
  const { listingId } = await params;
  return <ManageListing listingId={listingId} />;
}
