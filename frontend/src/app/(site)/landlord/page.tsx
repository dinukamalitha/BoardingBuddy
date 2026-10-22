import type { Metadata } from "next";
import { ListingsDashboard } from "@/components/landlord/listings-dashboard";

export const metadata: Metadata = { title: "My listings" };

export default function LandlordPage() {
  return (
    <div className="container-page py-10">
      <ListingsDashboard />
    </div>
  );
}
