import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { SignInPanel } from "@/components/auth/sign-in-panel";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <div className="container-page flex flex-1 items-start justify-center py-12 md:py-20">
      <Suspense fallback={<Skeleton className="h-96 w-full max-w-md" />}>
        <SignInPanel />
      </Suspense>
    </div>
  );
}
