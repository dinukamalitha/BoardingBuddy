import type { Metadata } from "next";
import { AdminNav } from "@/components/admin/admin-nav";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin · Boarding Buddy" } };

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="container-page space-y-6 py-8">
      <div className="space-y-1">
        <p className="text-sm font-medium text-primary">Admin console</p>
        <AdminNav />
      </div>
      {children}
    </div>
  );
}
