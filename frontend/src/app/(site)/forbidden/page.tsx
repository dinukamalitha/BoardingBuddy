import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Not available for your account" };

export default function ForbiddenPage() {
  return (
    <div className="container-page flex flex-1 flex-col items-center justify-center gap-4 py-20 text-center">
      <ShieldAlert className="size-12 text-warning" strokeWidth={1.5} aria-hidden />
      <h1 className="type-h1">This page isn&apos;t for your account</h1>
      <p className="max-w-md text-muted-foreground">Switch to an account with the right role, or head back to search for rooms.</p>
      <Button asChild>
        <Link href="/search">Find rooms</Link>
      </Button>
    </div>
  );
}
