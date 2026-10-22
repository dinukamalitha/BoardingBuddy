import { ModerationQueue } from "@/components/admin/moderation-queue";

export const metadata = { title: "Flagged reviews" };

export default function AdminPage() {
  return <ModerationQueue />;
}
