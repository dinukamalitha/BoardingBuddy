import Link from "next/link";
import { LogoMark } from "@/components/brand/logo";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t bg-background">
      <div className="container-page grid gap-8 py-10 md:grid-cols-[2fr_1fr_1fr_1fr]">
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <LogoMark />
            <span className="font-heading text-lg font-extrabold tracking-[-0.02em]">Boarding Buddy</span>
          </div>
          <p className="max-w-xs text-sm text-muted-foreground">Live close. Study better. Every room within 2km of your university, every review checked.</p>
        </div>
        <FooterCol
          title="Students"
          links={[
            { href: "/search", label: "Find rooms" },
            { href: "/#how-it-works", label: "How it works" },
            { href: "/#trust", label: "How reviews are checked" },
          ]}
        />
        <FooterCol
          title="Landlords"
          links={[
            { href: "/landlord/listings/new", label: "Publish your room" },
            { href: "/landlord", label: "My listings" },
          ]}
        />
        <FooterCol
          title="Help"
          links={[
            { href: "/#faq", label: "FAQ" },
            { href: "/#universities", label: "Universities covered" },
          ]}
        />
      </div>
      <div className="border-t">
        <p className="container-page py-4 text-sm text-muted-foreground">© 2026 Boarding Buddy. Made for students in Sri Lanka.</p>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <div>
      <h2 className="mb-2 font-heading text-sm font-semibold">{title}</h2>
      <ul className="space-y-1">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="inline-flex min-h-9 items-center text-sm text-muted-foreground hover:text-foreground">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
