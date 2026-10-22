"use client";

import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { reviewInputSchema, type ReviewFormValues } from "@/lib/validation";
import { ApiError } from "@/lib/api/client";
import type { ReviewInput } from "@/lib/api/types";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { StarInput } from "@/components/listing/rating";

/** Month inputs map to the first of the month (month precision encouraged). */
const toMonth = (d?: string) => (d ? d.slice(0, 7) : "");
const fromMonth = (m: string) => (m ? `${m}-01` : undefined);

export function ReviewForm({
  defaultValues,
  submitLabel = "Submit review",
  onSubmit,
  onCancel,
}: {
  defaultValues?: Partial<ReviewInput>;
  submitLabel?: string;
  onSubmit: (input: ReviewInput) => Promise<unknown>;
  onCancel?: () => void;
}) {
  const form = useForm<ReviewFormValues, unknown, ReviewInput>({
    resolver: zodResolver(reviewInputSchema),
    defaultValues: { rating: 0, title: "", text: "", ...defaultValues },
  });

  const submit = form.handleSubmit(async (values) => {
    try {
      await onSubmit({ ...values, title: values.title || undefined });
    } catch (error) {
      if (error instanceof ApiError) {
        const fields = error.fieldErrors;
        Object.entries(fields).forEach(([field, message]) => form.setError(field as keyof ReviewFormValues, { message }));
        if (!Object.keys(fields).length) form.setError("root", { message: error.problem.detail ?? error.problem.title });
      } else {
        form.setError("root", { message: "Something went wrong. Try again in a moment." });
      }
    }
  });

  const text = useWatch({ control: form.control, name: "text" }) ?? "";

  return (
    <Form {...form}>
      <form onSubmit={submit} className="space-y-5" noValidate>
        <FormField
          control={form.control}
          name="rating"
          render={({ field, fieldState }) => (
            <FormItem>
              <FormLabel>Your rating</FormLabel>
              <StarInput value={field.value} onChange={field.onChange} invalid={!!fieldState.error} />
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Title (optional)</FormLabel>
              <FormControl>
                <Input placeholder="e.g. Clean and close to class" maxLength={100} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="text"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Your review</FormLabel>
              <FormControl>
                <Textarea
                  rows={5}
                  placeholder="How long is the walk? Is it quiet? How quickly does the landlord fix things?"
                  maxLength={2000}
                  {...field}
                />
              </FormControl>
              <FormDescription className="flex justify-between">
                <span>Facts help most: distance, noise, water, Wi-Fi, safety.</span>
                <span className="tabular-nums">{text.length}/2000</span>
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid grid-cols-2 gap-3">
          <FormField
            control={form.control}
            name="stayedFrom"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Stayed from</FormLabel>
                <FormControl>
                  <Input type="month" value={toMonth(field.value)} onChange={(e) => field.onChange(fromMonth(e.target.value))} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="stayedTo"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Stayed until</FormLabel>
                <FormControl>
                  <Input type="month" value={toMonth(field.value)} onChange={(e) => field.onChange(fromMonth(e.target.value))} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        {form.formState.errors.root ? (
          <p role="alert" className="text-sm text-destructive">
            {form.formState.errors.root.message}
          </p>
        ) : null}
        <p className="text-sm text-muted-foreground">Every review is checked before it&apos;s published. It usually takes under a minute.</p>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          {onCancel ? (
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
          ) : null}
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? <Loader2 className="animate-spin" /> : null}
            {submitLabel}
          </Button>
        </div>
      </form>
    </Form>
  );
}
