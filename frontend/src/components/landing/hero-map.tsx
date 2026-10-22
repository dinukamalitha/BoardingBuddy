"use client";

import { SchematicMap } from "@/components/map/schematic-map";

const CENTER = { lat: 6.9022, lng: 79.8612 };
const offsets: [number, number][] = [
  [0.004, 0.003], [-0.006, 0.008], [0.009, -0.005], [-0.003, -0.011], [0.012, 0.006],
  [-0.01, -0.002], [0.002, 0.013], [0.007, -0.012], [-0.013, 0.006],
];

/** Decorative map preview for the hero: one university, its 2km circle and rooms. */
export function HeroMap() {
  return (
    <SchematicMap
      center={CENTER}
      centerLabel="Main gate"
      pins={offsets.map(([dLat, dLng], i) => ({
        id: String(i),
        location: { lat: CENTER.lat + dLat, lng: CENTER.lng + dLng },
        label: "Room",
      }))}
      selectedId="0"
      className="aspect-[4/3] w-full shadow-sm lg:aspect-auto lg:h-full"
      ariaLabel="Map preview: rooms within a 2km circle around a university's main gate"
    />
  );
}
