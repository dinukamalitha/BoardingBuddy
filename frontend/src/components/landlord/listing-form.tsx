"use client";

import * as React from "react";
import { useForm, useWatch, type Control } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Loader2, MapPin, TriangleAlert } from "lucide-react";
import { AMENITIES, GENDER_POLICIES, ROOM_TYPES, type GeoPoint, type Listing, type ListingInput } from "@/lib/api/types";
import { ApiError } from "@/lib/api/client";
import { AMENITY_LABEL, formatDistance, GENDER_POLICY_LABEL, ROOM_TYPE_LABEL, toMajor, toMinor } from "@/lib/format";
import { listingFormSchema, type ListingFormValues } from "@/lib/validation";
import { useLocationCheck, useUniversities } from "@/hooks/use-api";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { CampusMap } from "@/components/map/campus-map";
import { UniversityPicker } from "@/components/shared/university-picker";

type Output = Omit<ListingFormValues, "location"> & { location: GeoPoint };

function toFormValues(listing?: Listing): ListingFormValues {
  return {
    title: listing?.title ?? "",
    description: listing?.description ?? "",
    roomType: listing?.roomType ?? ("" as never),
    genderPolicy: listing?.genderPolicy ?? "ANY",
    monthlyRent: listing ? toMajor(listing.monthlyRent.amount) : (undefined as never),
    deposit: listing?.deposit ? toMajor(listing.deposit.amount) : undefined,
    billsIncluded: listing?.billsIncluded ?? false,
    capacity: listing?.capacity ?? 1,
    availableFrom: listing?.availableFrom ?? "",
    amenities: listing?.amenities ?? [],
    location: listing?.location ?? null,
    addressLine: listing?.addressLine ?? "",
    city: listing?.city ?? "",
  };
}

export function toListingInput(v: Output): ListingInput {
  return {
    title: v.title.trim(),
    description: v.description.trim(),
    roomType: v.roomType,
    genderPolicy: v.genderPolicy,
    monthlyRent: { amount: toMinor(v.monthlyRent), currency: "LKR" },
    deposit: v.deposit ? { amount: toMinor(v.deposit), currency: "LKR" } : undefined,
    billsIncluded: v.billsIncluded,
    capacity: v.capacity,
    availableFrom: v.availableFrom,
    amenities: v.amenities,
    location: { lat: +v.location.lat.toFixed(6), lng: +v.location.lng.toFixed(6) },
    addressLine: v.addressLine.trim(),
    city: v.city.trim(),
  };
}

/** Number inputs: empty stays undefined so zod can say "Enter the monthly rent". */
const numberProps = (field: { value?: number; onChange: (v: number | undefined) => void }) => ({
  value: field.value ?? "",
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => field.onChange(e.target.value === "" ? undefined : Number(e.target.value)),
});

export function ListingForm({
  listing,
  submitLabel,
  onSubmit,
}: {
  listing?: Listing;
  submitLabel: string;
  onSubmit: (input: ListingInput) => Promise<unknown>;
}) {
  const form = useForm<ListingFormValues, unknown, Output>({
    resolver: zodResolver(listingFormSchema) as never,
    defaultValues: toFormValues(listing),
  });

  React.useEffect(() => {
    if (listing) form.reset(toFormValues(listing));
    // Reset only when the server version changes, not on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listing?.id, listing?.version]);

  const submit = form.handleSubmit(async (values) => {
    try {
      await onSubmit(toListingInput(values));
    } catch (error) {
      if (error instanceof ApiError) {
        const fields = error.fieldErrors;
        for (const [field, message] of Object.entries(fields)) {
          const name = field.replace(/\.amount$/, "").replace(/^location\..*/, "location") as keyof ListingFormValues;
          form.setError(name, { message });
        }
        if (!Object.keys(fields).length) {
          form.setError("root", {
            message:
              error.code === "PRECONDITION_FAILED"
                ? "This listing changed in another tab. Reload to get the latest version, then save again."
                : error.problem.detail ?? error.problem.title,
          });
        }
      } else {
        form.setError("root", { message: "Something went wrong. Try again in a moment." });
      }
    }
  });

  return (
    <Form {...form}>
      <form onSubmit={submit} className="space-y-6" noValidate>
        <Card>
          <CardHeader>
            <CardTitle>The basics</CardTitle>
            <CardDescription>Lead with facts students care about: distance, price and what&apos;s included.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-5">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Title</FormLabel>
                  <FormControl>
                    <Input placeholder="Quiet single room near the main gate" maxLength={100} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea rows={6} maxLength={4000} placeholder="Furnished room with a study desk, attached bathroom and fast Wi-Fi. Ten minutes on foot to the faculty." {...field} />
                  </FormControl>
                  <FormDescription>Mention the walk to campus, noise, water, Wi-Fi and house rules.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid gap-5 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="roomType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Room type</FormLabel>
                    <Select value={field.value || undefined} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Choose a room type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {ROOM_TYPES.map((t) => (
                          <SelectItem key={t} value={t}>
                            {ROOM_TYPE_LABEL[t]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="genderPolicy"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Who can stay</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {GENDER_POLICIES.map((g) => (
                          <SelectItem key={g} value={g}>
                            {GENDER_POLICY_LABEL[g]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Price and availability</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-5 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="monthlyRent"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Monthly rent (LKR)</FormLabel>
                  <FormControl>
                    <Input type="number" inputMode="numeric" min={0} step={500} placeholder="25000" {...numberProps(field)} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="deposit"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Deposit (LKR, optional)</FormLabel>
                  <FormControl>
                    <Input type="number" inputMode="numeric" min={0} step={500} placeholder="50000" {...numberProps(field)} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="capacity"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Beds</FormLabel>
                  <FormControl>
                    <Input type="number" inputMode="numeric" min={1} max={20} {...numberProps(field)} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="availableFrom"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Available from</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="billsIncluded"
              render={({ field }) => (
                <FormItem className="flex min-h-11 flex-row items-center gap-3 sm:col-span-2">
                  <FormControl>
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                  <FormLabel className="font-normal">Water and electricity are included in the rent</FormLabel>
                </FormItem>
              )}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>What&apos;s included</CardTitle>
          </CardHeader>
          <CardContent>
            <FormField
              control={form.control}
              name="amenities"
              render={({ field }) => (
                <FormItem>
                  <div className="grid grid-cols-2 gap-1 sm:grid-cols-3">
                    {AMENITIES.map((a) => {
                      const checked = field.value.includes(a);
                      return (
                        <Label key={a} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-1 font-normal">
                          <Checkbox
                            checked={checked}
                            onCheckedChange={() => field.onChange(checked ? field.value.filter((x) => x !== a) : [...field.value, a])}
                          />
                          {AMENITY_LABEL[a]}
                        </Label>
                      );
                    })}
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
        </Card>

        <LocationCard control={form.control} setLocation={(loc) => form.setValue("location", loc, { shouldValidate: true, shouldDirty: true })} />

        {form.formState.errors.root ? (
          <Alert variant="destructive">
            <TriangleAlert aria-hidden />
            <AlertTitle>We couldn&apos;t save this yet</AlertTitle>
            <AlertDescription>{form.formState.errors.root.message}</AlertDescription>
          </Alert>
        ) : null}

        <div className="sticky bottom-0 z-10 -mx-4 flex justify-end gap-2 border-t bg-background/95 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-lg sm:border">
          <Button type="submit" disabled={form.formState.isSubmitting}>
            {form.formState.isSubmitting ? <Loader2 className="animate-spin" /> : null}
            {submitLabel}
          </Button>
        </div>
      </form>
    </Form>
  );
}

function LocationCard({ control, setLocation }: { control: Control<ListingFormValues, unknown, Output>; setLocation: (l: GeoPoint) => void }) {
  const location = useWatch({ control, name: "location" });
  const debounced = useDebouncedValue(location, 400);
  const check = useLocationCheck(debounced ?? null);
  const universities = useUniversities();
  const [nearUniversityId, setNearUniversityId] = React.useState<string>();

  // Centre on the chosen campus, else the nearest one to the pin, else the first.
  const centreUni =
    universities.data?.find((u) => u.id === nearUniversityId) ??
    universities.data?.find((u) => u.id === check.data?.nearbyUniversities[0]?.universityId) ??
    universities.data?.[0];
  const others = universities.data?.filter((u) => u.id !== centreUni?.id) ?? [];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Location</CardTitle>
        <CardDescription>Students only see rooms within 2km of their university. Drop the pin on your front gate.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <FormField
            control={control}
            name="addressLine"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Street address</FormLabel>
                <FormControl>
                  <Input autoComplete="street-address" placeholder="42/3 Reid Avenue" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={control}
            name="city"
            render={({ field }) => (
              <FormItem>
                <FormLabel>City or area</FormLabel>
                <FormControl>
                  <Input placeholder="Colombo 07" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid gap-2">
          <Label htmlFor="near-uni">Which university is it near?</Label>
          <UniversityPicker id="near-uni" universities={universities.data} value={nearUniversityId ?? centreUni?.id} onChange={setNearUniversityId} showCounts={false} />
          <p className="text-sm text-muted-foreground">This only moves the map. Then tap the map where the property is.</p>
        </div>

        <FormField
          control={control}
          name="location"
          render={({ fieldState }) => (
            <FormItem>
              <FormLabel>Pin</FormLabel>
              {centreUni ? (
                <CampusMap
                  center={centreUni.location}
                  centerLabel={centreUni.shortName ?? centreUni.name}
                  extraCampuses={others.map((u) => ({ id: u.id, location: u.location, label: u.shortName ?? u.name }))}
                  picked={location}
                  onPick={setLocation}
                  className="aspect-[16/10] w-full"
                  ariaLabel="Tap to place your property's pin. You can also type the coordinates below."
                />
              ) : null}
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-1.5">
                  <Label htmlFor="lat">Latitude</Label>
                  <Input
                    id="lat"
                    type="number"
                    step="0.000001"
                    value={location?.lat ?? ""}
                    aria-invalid={!!fieldState.error}
                    onChange={(e) => e.target.value && setLocation({ lat: Number(e.target.value), lng: location?.lng ?? centreUni?.location.lng ?? 0 })}
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="lng">Longitude</Label>
                  <Input
                    id="lng"
                    type="number"
                    step="0.000001"
                    value={location?.lng ?? ""}
                    aria-invalid={!!fieldState.error}
                    onChange={(e) => e.target.value && setLocation({ lat: location?.lat ?? centreUni?.location.lat ?? 0, lng: Number(e.target.value) })}
                  />
                </div>
              </div>
              <FormMessage />
            </FormItem>
          )}
        />

        <div aria-live="polite">
          {!location ? null : check.isFetching && !check.data ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" aria-hidden /> Checking distance to campus…
            </p>
          ) : check.data?.withinServiceArea ? (
            <Alert variant="success">
              <CheckCircle2 aria-hidden />
              <AlertTitle>Within 2km. Students can walk to class.</AlertTitle>
              <AlertDescription>
                <ul>
                  {check.data.nearbyUniversities.map((u) => (
                    <li key={u.universityId} className="flex items-center gap-1">
                      <MapPin className="size-4" aria-hidden /> {formatDistance(u.distanceM)} from {u.name}
                    </li>
                  ))}
                </ul>
              </AlertDescription>
            </Alert>
          ) : check.data ? (
            <Alert variant="warning">
              <TriangleAlert aria-hidden />
              <AlertTitle>This spot is more than 2km from every university</AlertTitle>
              <AlertDescription>You can save a draft, but you can&apos;t publish until the pin is within 2km so students can walk to class.</AlertDescription>
            </Alert>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
