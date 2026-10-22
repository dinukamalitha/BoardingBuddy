"use client";

import * as React from "react";
import type { GeoPoint } from "@/lib/api/types";
import { cn } from "@/lib/utils";
import type { CampusMapProps } from "./types";

const W = 800;
const H = 520;
const M_PER_DEG = 111_320;

/**
 * Brand-styled schematic map used when no Google Maps key is configured
 * (local dev, previews). Same semantics as the real map: teal pins, amber for
 * the selected one, slate graduation-cap pin for the university, and the 2km
 * radius as a teal circle at 8% fill with a dashed edge.
 */
export function SchematicMap({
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
  const svgRef = React.useRef<SVGSVGElement>(null);
  const scale = 210 / Math.max(radiusM, 1000); // px per metre
  const cosLat = Math.cos((center.lat * Math.PI) / 180);

  const project = (p: GeoPoint) => ({
    x: W / 2 + (p.lng - center.lng) * cosLat * M_PER_DEG * scale,
    y: H / 2 - (p.lat - center.lat) * M_PER_DEG * scale,
  });

  const unproject = (x: number, y: number): GeoPoint => ({
    lat: +(center.lat - (y - H / 2) / scale / M_PER_DEG).toFixed(6),
    lng: +(center.lng + (x - W / 2) / scale / M_PER_DEG / cosLat).toFixed(6),
  });

  const handleClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!onPick || !svgRef.current) return;
    const pt = svgRef.current.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const local = pt.matrixTransform(svgRef.current.getScreenCTM()!.inverse());
    onPick(unproject(local.x, local.y));
  };

  const r = radiusM * scale;
  const ordered = [...pins].sort((a, b) => (a.id === selectedId ? 1 : b.id === selectedId ? -1 : 0));

  return (
    <div className={cn("relative overflow-hidden rounded-lg border bg-[#EEF2F1] dark:bg-slate-900", className)}>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="xMidYMid meet"
        className={cn("size-full select-none", onPick && "cursor-crosshair")}
        role="img"
        aria-label={ariaLabel}
        onClick={handleClick}
      >
        {/* Streets */}
        <g className="stroke-white dark:stroke-slate-800" strokeLinecap="round">
          <path d="M-20 140 C 200 120, 420 190, 820 150" strokeWidth="14" fill="none" />
          <path d="M-20 390 C 240 420, 520 350, 820 400" strokeWidth="10" fill="none" />
          <path d="M180 -20 C 210 180, 150 360, 230 540" strokeWidth="10" fill="none" />
          <path d="M560 -20 C 520 160, 610 330, 580 540" strokeWidth="14" fill="none" />
          <path d="M-20 270 L 820 250" strokeWidth="6" fill="none" />
          <path d="M380 -20 L 420 540" strokeWidth="6" fill="none" />
        </g>
        <path d="M650 40 q 60 30 120 0 v 90 q -60 30 -120 0Z" className="fill-sky-200/70 dark:fill-sky-900/50" />
        <rect x="40" y="430" width="110" height="70" rx="12" className="fill-green-200/70 dark:fill-green-900/40" />

        {/* 2km radius: teal at 8% fill, dashed edge */}
        <circle cx={W / 2} cy={H / 2} r={r} className="fill-primary/[0.08] stroke-primary" strokeWidth="2" strokeDasharray="8 6" />

        {extraCampuses.map((c) => {
          const p = project(c.location);
          return (
            <g key={c.id} aria-hidden>
              <circle cx={p.x} cy={p.y} r={r} className="fill-primary/[0.05] stroke-primary/60" strokeWidth="1.5" strokeDasharray="6 6" />
              <CampusPin x={p.x} y={p.y} />
              <text x={p.x} y={p.y + 26} textAnchor="middle" className="fill-slate-700 text-[13px] font-semibold dark:fill-slate-200">
                {c.label}
              </text>
            </g>
          );
        })}

        <CampusPin x={W / 2} y={H / 2} />
        {centerLabel ? (
          <text x={W / 2} y={H / 2 + 26} textAnchor="middle" className="fill-slate-700 text-[13px] font-semibold dark:fill-slate-200">
            {centerLabel}
          </text>
        ) : null}

        {ordered.map((pin) => {
          const p = project(pin.location);
          const selected = pin.id === selectedId;
          return (
            <g
              key={pin.id}
              transform={`translate(${p.x} ${p.y})`}
              className="cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                onSelect?.(selected ? null : pin.id);
              }}
              onMouseEnter={() => onSelect?.(pin.id)}
              aria-hidden
            >
              <title>{pin.label}</title>
              <ListingPinShape selected={selected} />
            </g>
          );
        })}

        {picked ? (
          <g transform={`translate(${project(picked).x} ${project(picked).y})`} aria-hidden>
            <ListingPinShape selected />
          </g>
        ) : null}
      </svg>
      <p className="pointer-events-none absolute right-2 bottom-2 rounded bg-background/80 px-2 py-0.5 text-micro text-muted-foreground">
        Schematic map · {radiusM / 1000}km radius
      </p>
    </div>
  );
}

function ListingPinShape({ selected }: { selected?: boolean }) {
  const s = selected ? 1.25 : 1;
  return (
    <g transform={`scale(${s}) translate(-12 -30)`}>
      <path
        d="M12 0C5.4 0 0 5.2 0 11.6 0 20.3 12 30 12 30s12-9.7 12-18.4C24 5.2 18.6 0 12 0Z"
        className={selected ? "fill-brand-amber stroke-amber-900/40" : "fill-primary stroke-white"}
        strokeWidth="1.5"
      />
      <path d="M12 6.5 17.5 11v4.2c0 .4-.3.8-.8.8H7.3c-.4 0-.8-.4-.8-.8V11Z" className={selected ? "fill-amber-950" : "fill-white"} />
    </g>
  );
}

function CampusPin({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x - 16} ${y - 16})`}>
      <circle cx="16" cy="16" r="16" className="fill-slate-700 stroke-white dark:fill-slate-300 dark:stroke-slate-900" strokeWidth="2" />
      {/* graduation cap */}
      <path d="M16 9 6 13.5l10 4.5 10-4.5Z M10 16v4c0 1.2 2.7 2.5 6 2.5s6-1.3 6-2.5v-4l-6 2.7Z" className="fill-white dark:fill-slate-900" />
    </g>
  );
}
