"use client";

import * as React from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import type { University, UniversityInput } from "@/lib/api/types";
import { ApiError } from "@/lib/api/client";
import { pluralize } from "@/lib/format";
import { universityInputSchema, type UniversityFormValues } from "@/lib/validation";
import { useSaveUniversity, useUniversities } from "@/hooks/use-api";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CampusMap } from "@/components/map/campus-map";
import { ErrorState } from "@/components/shared/error-state";
import { PageHeader } from "@/components/shared/page-header";

export function UniversitiesAdmin() {
  const universities = useUniversities();
  const [editing, setEditing] = React.useState<University | "new" | null>(null);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Universities"
        description="The 2km radius is measured from each main gate. Moving a gate changes which rooms students see."
        actions={
          <Button onClick={() => setEditing("new")}>
            <Plus /> Add university
          </Button>
        }
      />
      {universities.error ? (
        <ErrorState error={universities.error} onRetry={() => universities.refetch()} />
      ) : universities.isPending ? (
        <Skeleton className="h-80" />
      ) : (
        <div className="rounded-lg border bg-card shadow-sm">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>City</TableHead>
                <TableHead>Main gate</TableHead>
                <TableHead className="text-right">Rooms within 2km</TableHead>
                <TableHead>
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {universities.data.map((u) => (
                <TableRow key={u.id}>
                  <TableCell>
                    <span className="font-medium">{u.name}</span>
                    {u.shortName ? <span className="text-muted-foreground"> · {u.shortName}</span> : null}
                  </TableCell>
                  <TableCell>{u.city}</TableCell>
                  <TableCell className="font-mono text-xs">
                    {u.location.lat.toFixed(4)}, {u.location.lng.toFixed(4)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{pluralize(u.activeListingCount, "room")}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm" onClick={() => setEditing(u)}>
                      <Pencil /> Edit
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      <UniversityDialog editing={editing} onClose={() => setEditing(null)} />
    </div>
  );
}

function UniversityDialog({ editing, onClose }: { editing: University | "new" | null; onClose: () => void }) {
  const save = useSaveUniversity();
  const existing = editing && editing !== "new" ? editing : undefined;
  const form = useForm<UniversityFormValues, unknown, UniversityInput>({
    resolver: zodResolver(universityInputSchema),
    values: {
      name: existing?.name ?? "",
      shortName: existing?.shortName ?? "",
      city: existing?.city ?? "",
      location: existing?.location ?? { lat: 6.9022, lng: 79.8612 },
    },
  });
  const location = useWatch({ control: form.control, name: "location" });

  const submit = form.handleSubmit(async (input) => {
    try {
      await save.mutateAsync({ id: existing?.id, input: { ...input, shortName: input.shortName || undefined } });
      toast.success(existing ? "University updated" : "University added");
      onClose();
    } catch (error) {
      if (error instanceof ApiError) {
        Object.entries(error.fieldErrors).forEach(([f, m]) => form.setError(f.startsWith("location") ? "location" : (f as keyof UniversityFormValues), { message: m }));
        if (!error.problem.errors?.length) form.setError("root", { message: error.problem.detail ?? error.problem.title });
      }
    }
  });

  return (
    <Dialog open={!!editing} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{existing ? "Edit university" : "Add university"}</DialogTitle>
          <DialogDescription>Tap the map on the main gate, or type the coordinates.</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={submit} className="grid gap-4" noValidate>
            <div className="grid gap-4 sm:grid-cols-[2fr_1fr]">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input placeholder="University of Moratuwa" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="shortName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Short name</FormLabel>
                    <FormControl>
                      <Input placeholder="UoM" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="city"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>City</FormLabel>
                  <FormControl>
                    <Input placeholder="Moratuwa" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="location"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Main gate</FormLabel>
                  <CampusMap
                    center={field.value}
                    onPick={(loc) => field.onChange(loc)}
                    className="aspect-[16/9] w-full"
                    ariaLabel="Tap to move the main gate"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <Input
                      type="number"
                      step="0.000001"
                      aria-label="Latitude"
                      value={location.lat}
                      onChange={(e) => field.onChange({ ...field.value, lat: Number(e.target.value) })}
                    />
                    <Input
                      type="number"
                      step="0.000001"
                      aria-label="Longitude"
                      value={location.lng}
                      onChange={(e) => field.onChange({ ...field.value, lng: Number(e.target.value) })}
                    />
                  </div>
                  <FormDescription>The map re-centres on the gate; the dashed circle shows the 2km area.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            {form.formState.errors.root ? <p className="text-sm text-destructive">{form.formState.errors.root.message}</p> : null}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? <Loader2 className="animate-spin" /> : null}
                {existing ? "Save university" : "Add university"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
