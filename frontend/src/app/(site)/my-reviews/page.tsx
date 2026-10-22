import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { MyReviews } from "@/components/reviews/my-reviews";

export const metadata: Metadata = { title: "My reviews" };

export default function MyReviewsPage() {
  return (
    <div className="container-page max-w-3xl space-y-8 py-10">
      <PageHeader title="My reviews" description="Every review is checked before it's published. Edits are checked again." />
      <MyReviews />
    </div>
  );
}
