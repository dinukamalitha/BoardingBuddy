"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signOut } from "next-auth/react";
import { AlertTriangle, Loader2, Mail } from "lucide-react";
import { toast } from "sonner";
import { ApiError } from "@/lib/api/client";
import type { UserProfile } from "@/lib/api/types";
import { formatDate } from "@/lib/format";
import { profileFormSchema, type ProfileFormValues } from "@/lib/validation";
import { useDeactivateMe, useMe, useUniversities, useUpdateMe } from "@/hooks/use-api";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/shared/error-state";
import { UniversityPicker } from "@/components/shared/university-picker";

const ROLE_LABEL = { STUDENT: "Student", LANDLORD: "Landlord", ADMIN: "Admin" } as const;

export function AccountView() {
  const me = useMe();
  if (me.isPending) return <Skeleton className="h-96" />;
  if (me.error) return <ErrorState error={me.error} onRetry={() => me.refetch()} />;
  return (
    <div className="space-y-6">
      <ProfileCard me={me.data} />
      <DangerZone />
    </div>
  );
}

function ProfileCard({ me }: { me: UserProfile }) {
  const universities = useUniversities();
  const update = useUpdateMe();
  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    values: { displayName: me.displayName, phone: me.phone ?? "", universityId: me.universityId },
  });

  const submit = form.handleSubmit(async (values) => {
    // JSON Merge Patch: send only what changed; empty phone clears it.
    const patch: Record<string, unknown> = {};
    if (values.displayName !== me.displayName) patch.displayName = values.displayName;
    if ((values.phone || undefined) !== me.phone) patch.phone = values.phone || null;
    if (me.role === "STUDENT" && values.universityId !== me.universityId) patch.universityId = values.universityId ?? null;
    if (!Object.keys(patch).length) {
      toast.info("Nothing to save");
      return;
    }
    try {
      await update.mutateAsync({ patch, version: me.version });
      toast.success("Profile saved");
    } catch (error) {
      if (error instanceof ApiError && error.code === "VALIDATION_FAILED") {
        Object.entries(error.fieldErrors).forEach(([f, m]) => form.setError(f as keyof ProfileFormValues, { message: m }));
      } else if (error instanceof ApiError) {
        form.setError("root", { message: error.code === "PRECONDITION_FAILED" ? "Your profile changed in another tab. Reload and try again." : error.problem.detail ?? error.problem.title });
      }
    }
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2">
          Your profile <Badge variant="secondary">{ROLE_LABEL[me.role]}</Badge>
        </CardTitle>
        <CardDescription>Member since {formatDate(me.createdAt)}</CardDescription>
      </CardHeader>
      <CardContent>
        {me.role === "LANDLORD" && !me.phone ? (
          <Alert variant="warning" className="mb-6">
            <AlertTriangle aria-hidden />
            <AlertTitle>Add a phone number to publish</AlertTitle>
            <AlertDescription>Students need a way to reach you before your rooms can go live.</AlertDescription>
          </Alert>
        ) : null}
        <Form {...form}>
          <form onSubmit={submit} className="grid max-w-xl gap-5" noValidate>
            <div className="grid gap-2">
              <span className="text-sm font-medium">Email</span>
              <p className="flex min-h-11 items-center gap-2 rounded-md bg-muted px-3 text-sm">
                <Mail className="size-4 text-muted-foreground" aria-hidden /> {me.email}
              </p>
              <p className="text-sm text-muted-foreground">Change your email or password in your sign-in account settings.</p>
            </div>
            <FormField
              control={form.control}
              name="displayName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input autoComplete="name" {...field} />
                  </FormControl>
                  <FormDescription>Shown on your reviews and listings.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Phone {me.role === "LANDLORD" ? "" : "(optional)"}</FormLabel>
                  <FormControl>
                    <Input type="tel" autoComplete="tel" placeholder="+94771234567" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {me.role === "STUDENT" ? (
              <FormField
                control={form.control}
                name="universityId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Your university</FormLabel>
                    <UniversityPicker universities={universities.data} value={field.value} onChange={field.onChange} showCounts={false} />
                    <FormDescription>We&apos;ll use it as your default search.</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            ) : null}
            {form.formState.errors.root ? (
              <p role="alert" className="text-sm text-destructive">
                {form.formState.errors.root.message}
              </p>
            ) : null}
            <div>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? <Loader2 className="animate-spin" /> : null}
                Save profile
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}

function DangerZone() {
  const deactivate = useDeactivateMe();
  return (
    <Card className="border-destructive/30">
      <CardHeader>
        <CardTitle>Deactivate account</CardTitle>
        <CardDescription>
          Your listings are hidden straight away. Reviews you wrote stay up as &ldquo;Former student&rdquo;. Personal data is erased after 30 days.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" className="border-destructive/40 text-destructive hover:bg-destructive/10">
              Deactivate account
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Deactivate your account?</AlertDialogTitle>
              <AlertDialogDescription>You&apos;ll be signed out and won&apos;t be able to sign back in with this account.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep my account</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                onClick={async () => {
                  await deactivate.mutateAsync();
                  await signOut({ callbackUrl: "/" });
                }}
              >
                Deactivate
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardContent>
    </Card>
  );
}
