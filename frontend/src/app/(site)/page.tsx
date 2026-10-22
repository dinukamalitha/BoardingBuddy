import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, Building2, GraduationCap, Home, MapPin, Navigation, ShieldCheck, Sparkles } from "lucide-react";
import { getUniversities } from "@/lib/api/server";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { TrustBadge } from "@/components/listing/badges";
import { HeroMap } from "@/components/landing/hero-map";
import { HeroSearch } from "@/components/landing/hero-search";
import { UniversitiesClient } from "@/components/landing/universities-client";
import { UniversityList } from "@/components/landing/university-list";

/**
 * Landing page sells one idea, in order: near campus, honest reviews,
 * effortless for landlords. One amber element on the page: "Find rooms".
 */
export default async function LandingPage() {
  const universities = await getUniversities();

  return (
    <>
      {/* 1. Hero */}
      <section className="border-b bg-background">
        <div className="container-page grid gap-10 py-12 md:py-16 lg:grid-cols-[1.05fr_1fr] lg:items-stretch lg:py-20">
          <div className="flex flex-col justify-center gap-6">
            <p className="inline-flex w-fit items-center gap-2 rounded-full bg-secondary px-3 py-1 text-sm font-medium text-secondary-foreground">
              <MapPin className="size-4" strokeWidth={1.5} aria-hidden /> Every room within 2km of campus
            </p>
            <h1 className="type-display text-balance">Live close. Study better.</h1>
            <p className="max-w-xl text-lg text-muted-foreground">
              Boarding Buddy only lists rooms within a 2km walk of your university. Read reviews from real students, checked for fakes
              before anyone sees them, and get walking directions in one tap.
            </p>
            <HeroSearch initialUniversities={universities} />
            <TrustBadge label="Reviews checked before they're published" />
          </div>
          <div className="min-h-72">
            <HeroMap />
          </div>
        </div>
      </section>

      {/* 2. How it works */}
      <section id="how-it-works" className="scroll-mt-20 py-14 md:py-20">
        <div className="container-page">
          <h2 className="type-h2 mb-8 text-center">How it works</h2>
          <ol className="grid gap-4 md:grid-cols-3">
            {[
              { icon: GraduationCap, title: "Pick your university", body: "Choose where you study. We measure every distance from the main gate." },
              { icon: Home, title: "Browse rooms within 2km", body: "See price, distance, rating and verification up front, nearest first." },
              { icon: Navigation, title: "Get walking directions", body: "One tap opens the walking route in Google Maps, so you know the real time to class." },
            ].map((step, i) => (
              <li key={step.title} className="rounded-lg border bg-card p-4 shadow-sm md:p-6">
                <div className="mb-4 flex items-center gap-3">
                  <span className="flex size-11 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
                    <step.icon className="size-6" strokeWidth={1.5} aria-hidden />
                  </span>
                  <span className="text-sm font-semibold text-muted-foreground">Step {i + 1}</span>
                </div>
                <h3 className="type-h3 mb-1">{step.title}</h3>
                <p className="text-muted-foreground">{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* 3. Trust */}
      <section id="trust" className="scroll-mt-20 border-y bg-background py-14 md:py-20">
        <div className="container-page grid items-center gap-8 md:grid-cols-[auto_1fr]">
          <span className="flex size-20 items-center justify-center rounded-2xl bg-success/10 text-success">
            <ShieldCheck className="size-10" strokeWidth={1.5} aria-hidden />
          </span>
          <div className="space-y-3">
            <h2 className="type-h2">Reviews you can trust</h2>
            <p className="max-w-3xl text-lg text-muted-foreground">
              Every review is checked by AI for fakes, spam and personal attacks before it&apos;s published, and anything unclear goes to
              a person on our team. Only checked reviews count toward a room&apos;s rating.
            </p>
            <TrustBadge />
          </div>
        </div>
      </section>

      {/* 4. For landlords */}
      <section id="landlords" className="scroll-mt-20 bg-secondary py-14 text-secondary-foreground md:py-20">
        <div className="container-page grid items-center gap-10 md:grid-cols-2">
          <div className="space-y-4">
            <p className="inline-flex items-center gap-2 text-sm font-semibold">
              <Building2 className="size-5" strokeWidth={1.5} aria-hidden /> For landlords
            </p>
            <h2 className="type-h2 text-foreground dark:text-secondary-foreground">List your room in about 5 minutes</h2>
            <p className="text-lg">
              Your listing appears only to students at nearby universities, so every enquiry is relevant. Add a few photos, drop a pin,
              and publish.
            </p>
            <Button asChild size="lg">
              <Link href="/landlord/listings/new">
                Publish your room <ArrowRight />
              </Link>
            </Button>
          </div>
          <ul className="grid gap-3">
            {[
              { icon: MapPin, text: "We check the 2km rule as you drop the pin, before you finish the form." },
              { icon: Sparkles, text: "Show at least 4 photos: room, bathroom, kitchen or dining, and the building." },
              { icon: ShieldCheck, text: "See new reviews on your listing as soon as they're checked." },
            ].map((f) => (
              <li key={f.text} className="flex gap-3 rounded-lg bg-background/70 p-4 text-foreground shadow-sm dark:bg-background/40">
                <f.icon className="mt-0.5 size-5 shrink-0 text-primary" strokeWidth={1.5} aria-hidden />
                <span>{f.text}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 5. Universities covered */}
      <section id="universities" className="scroll-mt-20 py-14 md:py-20">
        <div className="container-page">
          <h2 className="type-h2 mb-2">Universities covered</h2>
          <p className="mb-8 text-muted-foreground">Rooms counted within 2km of each main gate.</p>
          {universities ? (
            <UniversityList universities={universities} />
          ) : (
            <Suspense fallback={<Skeleton className="h-40" />}>
              <UniversitiesClient />
            </Suspense>
          )}
        </div>
      </section>

      {/* 6. FAQ */}
      <section id="faq" className="scroll-mt-20 border-t bg-background py-14 md:py-20">
        <div className="container-page max-w-3xl">
          <h2 className="type-h2 mb-6">Questions</h2>
          <Accordion type="single" collapsible>
            {FAQ.map((f) => (
              <AccordionItem key={f.q} value={f.q}>
                <AccordionTrigger>{f.q}</AccordionTrigger>
                <AccordionContent>{f.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>
    </>
  );
}

const FAQ = [
  {
    q: "Why only rooms within 2km?",
    a: "2km is about a 25-minute walk. Living that close saves money on transport, keeps you safe on the way home after late lectures, and gives you more time to study.",
  },
  {
    q: "How are reviews checked?",
    a: "When a student posts a review, our AI checks it for spam, fake reviews, personal details and personal attacks. If it's unsure, a person on our team reads it. Reviews appear once they pass, usually within a minute.",
  },
  {
    q: "How is the distance measured?",
    a: "From each room's pin to the university's main gate, in a straight line. We show an estimate of walking time, and Google Maps gives you the exact route.",
  },
  {
    q: "I'm a parent. How do I know the room is safe?",
    a: "You can see exactly where the room is and how far it is from class, read checked reviews from students who lived there, and look for the Verified landlord badge.",
  },
  {
    q: "How much does it cost to list a room?",
    a: "Listing is free while we launch. Create an account as a landlord, add at least 4 photos, and publish.",
  },
];
