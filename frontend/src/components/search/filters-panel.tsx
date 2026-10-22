"use client";

import * as React from "react";
import { AMENITIES, GENDER_POLICIES, ROOM_TYPES, type Amenity, type RoomType } from "@/lib/api/types";
import { AMENITY_LABEL, GENDER_POLICY_LABEL, ROOM_TYPE_LABEL } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import type { SearchFilters } from "./use-search-filters";

function toggle<T>(arr: T[], v: T) {
  return arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v];
}

function Fieldset({ legend, children }: { legend: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-3">
      <legend className="mb-3 font-heading text-base font-semibold">{legend}</legend>
      {children}
    </fieldset>
  );
}

/**
 * Search filters. Edits a local draft; the parent applies it so the results
 * don't jump around on every keystroke.
 */
export function FiltersPanel({ draft, onChange }: { draft: SearchFilters; onChange: (d: SearchFilters) => void }) {
  const set = (patch: Partial<SearchFilters>) => onChange({ ...draft, ...patch });

  return (
    <div className="space-y-6">
      <Fieldset legend="Monthly rent (LKR)">
        <div className="grid grid-cols-2 gap-3">
          <div className="grid gap-1.5">
            <Label htmlFor="min-rent">Min</Label>
            <Input
              id="min-rent"
              type="number"
              inputMode="numeric"
              min={0}
              step={500}
              placeholder="Any"
              value={draft.minRent ?? ""}
              onChange={(e) => set({ minRent: e.target.value ? Number(e.target.value) : undefined })}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="max-rent">Max</Label>
            <Input
              id="max-rent"
              type="number"
              inputMode="numeric"
              min={0}
              step={500}
              placeholder="Any"
              value={draft.maxRent ?? ""}
              onChange={(e) => set({ maxRent: e.target.value ? Number(e.target.value) : undefined })}
            />
          </div>
        </div>
      </Fieldset>
      <Separator />
      <Fieldset legend="Room type">
        <div className="grid grid-cols-2 gap-2">
          {ROOM_TYPES.map((t) => (
            <CheckRow key={t} id={`rt-${t}`} label={ROOM_TYPE_LABEL[t]} checked={draft.roomType.includes(t)} onChange={() => set({ roomType: toggle<RoomType>(draft.roomType, t) })} />
          ))}
        </div>
      </Fieldset>
      <Separator />
      <Fieldset legend="Who can stay">
        <RadioGroup value={draft.genderPolicy ?? "ANY"} onValueChange={(v) => set({ genderPolicy: v as SearchFilters["genderPolicy"] })} className="gap-1">
          {GENDER_POLICIES.map((g) => (
            <Label key={g} htmlFor={`g-${g}`} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-1 font-normal">
              <RadioGroupItem id={`g-${g}`} value={g} />
              {g === "ANY" ? "No preference" : GENDER_POLICY_LABEL[g]}
            </Label>
          ))}
        </RadioGroup>
        <p className="text-sm text-muted-foreground">Rooms open to any gender always show.</p>
      </Fieldset>
      <Separator />
      <Fieldset legend="Rating">
        <RadioGroup
          value={String(draft.minRating ?? 0)}
          onValueChange={(v) => set({ minRating: Number(v) || undefined })}
          className="flex flex-wrap gap-2"
        >
          {[0, 3, 4, 4.5].map((r) => (
            <Label
              key={r}
              htmlFor={`r-${r}`}
              className={cn(
                "flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-3 font-normal has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-secondary",
              )}
            >
              <RadioGroupItem id={`r-${r}`} value={String(r)} className="sr-only" />
              {r ? `${r}+ stars` : "Any"}
            </Label>
          ))}
        </RadioGroup>
      </Fieldset>
      <Separator />
      <Fieldset legend="Must have">
        <div className="grid grid-cols-2 gap-2">
          {AMENITIES.map((a) => (
            <CheckRow key={a} id={`am-${a}`} label={AMENITY_LABEL[a]} checked={draft.amenities.includes(a)} onChange={() => set({ amenities: toggle<Amenity>(draft.amenities, a) })} />
          ))}
        </div>
      </Fieldset>
      <Separator />
      <Fieldset legend="Move in by">
        <Input type="date" aria-label="Move in by" value={draft.availableBy ?? ""} onChange={(e) => set({ availableBy: e.target.value || undefined })} />
      </Fieldset>
    </div>
  );
}

function CheckRow({ id, label, checked, onChange }: { id: string; label: string; checked: boolean; onChange: () => void }) {
  return (
    <Label htmlFor={id} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-1 font-normal">
      <Checkbox id={id} checked={checked} onCheckedChange={onChange} />
      {label}
    </Label>
  );
}
