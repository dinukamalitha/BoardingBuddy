"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { AlertTriangle, ArrowRight, Building2, GraduationCap, Loader2, ShieldCheck } from "lucide-react";
import { env } from "@/lib/env";
import { DEMO_ACCOUNTS } from "@/lib/mock/accounts";
import { LogoMark } from "@/components/brand/logo";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

const ERRORS: Record<string, string> = {
  OAuthSignin: "We couldn't reach the sign-in service. Try again in a moment.",
  OAuthCallback: "Sign-in didn't finish. Try again.",
  CredentialsSignin: "That demo account isn't available. Pick another one.",
  SessionRequired: "Sign in to see that page.",
  default: "Something went wrong signing you in. Try again.",
};

const ROLE_ICON = { Student: GraduationCap, Landlord: Building2, Admin: ShieldCheck } as const;

/** Keycloak handles passwords, Google sign-in and registration on its hosted pages. */
export function SignInPanel() {
  const params = useSearchParams();
  const callbackUrl = params.get("callbackUrl") ?? "/";
  const error = params.get("error");
  const [pending, setPending] = React.useState<string | null>(null);

  const go = (key: string, fn: () => Promise<unknown>) => {
    setPending(key);
    fn().catch(() => setPending(null));
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader className="items-center text-center">
        <LogoMark className="mx-auto size-12" />
        <CardTitle className="type-h2">Welcome back</CardTitle>
        <CardDescription>Sign in to save time, write reviews or manage your rooms.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {error ? (
          <Alert variant="destructive">
            <AlertTriangle aria-hidden />
            <AlertTitle>Couldn&apos;t sign you in</AlertTitle>
            <AlertDescription>{ERRORS[error] ?? ERRORS.default}</AlertDescription>
          </Alert>
        ) : null}

        {env.mock ? (
          <>
            <p className="text-sm text-muted-foreground">
              Mock mode is on, so there&apos;s no password. Choose a demo account to explore each role.
            </p>
            <ul className="space-y-2">
              {DEMO_ACCOUNTS.map((a) => {
                const Icon = ROLE_ICON[a.role];
                return (
                  <li key={a.userId}>
                    <button
                      type="button"
                      disabled={!!pending}
                      onClick={() => go(a.userId, () => signIn("demo", { userId: a.userId, callbackUrl }))}
                      className="flex w-full items-center gap-3 rounded-lg border p-3 text-left transition-colors hover:border-primary hover:bg-muted/50 focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-60"
                    >
                      <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
                        <Icon className="size-5" strokeWidth={1.5} aria-hidden />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold">
                          {a.name} <span className="font-normal text-muted-foreground">· {a.role}</span>
                        </span>
                        <span className="block text-sm text-muted-foreground">{a.blurb}</span>
                      </span>
                      {pending === a.userId ? <Loader2 className="size-5 animate-spin" aria-label="Signing in" /> : <ArrowRight className="size-5 text-muted-foreground" aria-hidden />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        ) : (
          <>
            <Button className="w-full" size="lg" disabled={!!pending} onClick={() => go("signin", () => signIn("keycloak", { callbackUrl }))}>
              {pending === "signin" ? <Loader2 className="animate-spin" /> : null}
              Sign in
            </Button>
            <p className="text-center text-sm text-muted-foreground">Use your email or continue with Google on the next screen.</p>
            <div className="flex items-center gap-3">
              <Separator className="flex-1" />
              <span className="text-sm text-muted-foreground">New here?</span>
              <Separator className="flex-1" />
            </div>
            <Button
              variant="outline"
              className="w-full"
              disabled={!!pending}
              onClick={() => go("register", () => signIn("keycloak", { callbackUrl }, { prompt: "create" }))}
            >
              Create an account
            </Button>
            <p className="text-center text-sm text-muted-foreground">You&apos;ll choose whether you&apos;re a student or a landlord.</p>
          </>
        )}
      </CardContent>
    </Card>
  );
}
