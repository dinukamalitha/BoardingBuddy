import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/page-header";
import { AccountView } from "@/components/account/profile-form";

export const metadata: Metadata = { title: "Account" };

export default function AccountPage() {
  return (
    <div className="container-page max-w-3xl space-y-8 py-10">
      <PageHeader title="Account" description="Keep your details up to date so students and landlords can trust who they're dealing with." />
      <AccountView />
    </div>
  );
}
