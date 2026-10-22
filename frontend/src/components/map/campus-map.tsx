"use client";

import dynamic from "next/dynamic";
import { env } from "@/lib/env";
import { Skeleton } from "@/components/ui/skeleton";
import { SchematicMap } from "./schematic-map";
import type { CampusMapProps } from "./types";

const GoogleCampusMap = dynamic(() => import("./google-map").then((m) => m.GoogleCampusMap), {
  ssr: false,
  loading: () => <Skeleton className="size-full rounded-lg" />,
});

/** Google Maps when a key is configured, otherwise the brand schematic map. */
export function CampusMap(props: CampusMapProps) {
  return env.googleMapsApiKey ? <GoogleCampusMap {...props} /> : <SchematicMap {...props} />;
}

export type { CampusMapProps, MapPinData } from "./types";
