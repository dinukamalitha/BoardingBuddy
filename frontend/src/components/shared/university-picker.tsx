"use client";

import * as React from "react";
import { Check, ChevronsUpDown, GraduationCap } from "lucide-react";
import type { University } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import { pluralize } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

/** Searchable university combobox ("Which university?"). */
export function UniversityPicker({
  universities,
  value,
  onChange,
  placeholder = "Which university?",
  className,
  size = "default",
  id,
  showCounts = true,
  invalid,
  disabled,
}: {
  universities: University[] | undefined;
  value: string | undefined;
  onChange: (id: string) => void;
  placeholder?: string;
  className?: string;
  size?: "default" | "lg";
  id?: string;
  showCounts?: boolean;
  invalid?: boolean;
  disabled?: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const selected = universities?.find((u) => u.id === value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          aria-invalid={invalid}
          disabled={disabled || !universities}
          size={size === "lg" ? "lg" : "default"}
          className={cn("w-full justify-between font-normal", !selected && "text-muted-foreground", className)}
        >
          <span className="flex min-w-0 items-center gap-2">
            <GraduationCap className="text-primary" strokeWidth={1.5} aria-hidden />
            <span className="truncate">{selected ? selected.name : universities ? placeholder : "Loading universities…"}</span>
          </span>
          <ChevronsUpDown className="size-4 opacity-50" aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-(--radix-popover-trigger-width) min-w-72 p-0" align="start">
        <Command
          filter={(itemValue, search) => (itemValue.toLowerCase().includes(search.toLowerCase()) ? 1 : 0)}
        >
          <CommandInput placeholder="Search by name, short name or city" />
          <CommandList>
            <CommandEmpty>We don&apos;t cover that university yet.</CommandEmpty>
            <CommandGroup>
              {universities?.map((u) => (
                <CommandItem
                  key={u.id}
                  value={`${u.name} ${u.shortName ?? ""} ${u.city}`}
                  onSelect={() => {
                    onChange(u.id);
                    setOpen(false);
                  }}
                >
                  <Check className={cn("text-primary", value === u.id ? "opacity-100" : "opacity-0")} aria-hidden />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate font-medium">{u.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {u.city}
                      {showCounts ? ` · ${pluralize(u.activeListingCount, "room")} within 2km` : ""}
                    </span>
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
