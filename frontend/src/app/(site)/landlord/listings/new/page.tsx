import type { Metadata } from "next";
import { NewListing } from "@/components/landlord/new-listing";

export const metadata: Metadata = { title: "Add a room" };

export default function NewListingPage() {
  return (
    <div className="container-page max-w-4xl py-10">
      <NewListing />
    </div>
  );
}
