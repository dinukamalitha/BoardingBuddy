"use client";

import * as React from "react";
import { AdvancedMarker, APIProvider, Circle, Map, Polyline, useMap } from "@vis.gl/react-google-maps";
import { GraduationCap, Home } from "lucide-react";
import { useTheme } from "next-themes";
import { env } from "@/lib/env";
import { cn } from "@/lib/utils";
import type { GeoPoint } from "@/lib/api/types";
import type { CampusMapProps } from "./types";

const TEAL = "#0F766E";

/** Dashed circle edge: Google circles can't dash, so trace it with a polyline. */
function dashedRing(center: GeoPoint, radiusM: number, steps = 96): GeoPoint[] {
  const cosLat = Math.cos((center.lat * Math.PI) / 180);
  return Array.from({ length: steps + 1 }, (_, i) => {
    const a = (i / steps) * Math.PI * 2;
    return {
      lat: center.lat + (radiusM * Math.cos(a)) / 111_320,
      lng: center.lng + (radiusM * Math.sin(a)) / (111_320 * cosLat),
    };
  });
}

function FitRadius({ center, radiusM }: { center: GeoPoint; radiusM: number }) {
  const map = useMap();
  React.useEffect(() => {
    if (!map) return;
    const ring = dashedRing(center, radiusM, 8);
    const bounds = new google.maps.LatLngBounds();
    ring.forEach((p) => bounds.extend(p));
    map.fitBounds(bounds, 16);
  }, [map, center, radiusM]);
  return null;
}

export function GoogleCampusMap({
  center,
  centerLabel,
  radiusM = 2000,
  extraCampuses = [],
  pins = [],
  selectedId,
  onSelect,
  onPick,
  picked,
  className,
  ariaLabel,
}: CampusMapProps) {
  const { resolvedTheme } = useTheme();
  const dashed = React.useMemo(() => dashedRing(center, radiusM), [center, radiusM]);

  return (
    <div className={cn("relative overflow-hidden rounded-lg border", className)} role="region" aria-label={ariaLabel}>
      <APIProvider apiKey={env.googleMapsApiKey}>
        <Map
          mapId={env.googleMapsMapId}
          defaultCenter={center}
          defaultZoom={14}
          gestureHandling="cooperative"
          disableDefaultUI
          zoomControl
          colorScheme={resolvedTheme === "dark" ? "DARK" : "LIGHT"}
          onClick={(e) => e.detail.latLng && onPick?.(e.detail.latLng)}
          className="size-full"
        >
          <FitRadius center={center} radiusM={radiusM} />
          <Circle center={center} radius={radiusM} fillColor={TEAL} fillOpacity={0.08} strokeOpacity={0} clickable={false} />
          <Polyline
            path={dashed}
            strokeOpacity={0}
            clickable={false}
            icons={[
              {
                icon: { path: "M 0,-1 0,1", strokeOpacity: 1, strokeColor: TEAL, scale: 2 },
                offset: "0",
                repeat: "12px",
              },
            ]}
          />
          <AdvancedMarker position={center} title={centerLabel} zIndex={1}>
            <span className="flex size-8 items-center justify-center rounded-full border-2 border-white bg-slate-700 text-white shadow-lg">
              <GraduationCap className="size-4" strokeWidth={1.5} />
            </span>
          </AdvancedMarker>
          {extraCampuses.map((c) => (
            <React.Fragment key={c.id}>
              <Circle center={c.location} radius={radiusM} fillColor={TEAL} fillOpacity={0.05} strokeColor={TEAL} strokeOpacity={0.5} strokeWeight={1} clickable={false} />
              <AdvancedMarker position={c.location} title={c.label}>
                <span className="flex size-8 items-center justify-center rounded-full border-2 border-white bg-slate-700 text-white shadow-lg">
                  <GraduationCap className="size-4" strokeWidth={1.5} />
                </span>
              </AdvancedMarker>
            </React.Fragment>
          ))}
          {pins.map((pin) => {
            const selected = pin.id === selectedId;
            return (
              <AdvancedMarker
                key={pin.id}
                position={pin.location}
                title={pin.label}
                zIndex={selected ? 10 : 2}
                onClick={() => onSelect?.(selected ? null : pin.id)}
              >
                <MarkerPin selected={selected} />
              </AdvancedMarker>
            );
          })}
          {picked ? (
            <AdvancedMarker position={picked} zIndex={20}>
              <MarkerPin selected />
            </AdvancedMarker>
          ) : null}
        </Map>
      </APIProvider>
    </div>
  );
}

function MarkerPin({ selected }: { selected?: boolean }) {
  return (
    <span
      className={cn(
        "flex items-center justify-center rounded-full border-2 border-white shadow-lg transition-transform duration-150",
        selected ? "size-10 bg-brand-amber text-brand-amber-foreground" : "size-8 bg-primary text-primary-foreground",
      )}
    >
      <Home className={selected ? "size-5" : "size-4"} strokeWidth={1.5} />
    </span>
  );
}
