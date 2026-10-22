import { AirVent, Bath, Cctv, CircleParking, CookingPot, Droplets, LampDesk, Sofa, Utensils, WashingMachine, Wifi } from "lucide-react";
import type { Amenity } from "@/lib/api/types";
import { AMENITY_LABEL } from "@/lib/format";

const ICONS: Record<Amenity, typeof Wifi> = {
  WIFI: Wifi,
  AIR_CONDITIONING: AirVent,
  ATTACHED_BATHROOM: Bath,
  KITCHEN_ACCESS: CookingPot,
  MEALS_INCLUDED: Utensils,
  LAUNDRY: WashingMachine,
  PARKING: CircleParking,
  STUDY_DESK: LampDesk,
  HOT_WATER: Droplets,
  CCTV: Cctv,
  FURNISHED: Sofa,
};

export function AmenityList({ amenities }: { amenities: Amenity[] }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {amenities.map((a) => {
        const Icon = ICONS[a];
        return (
          <li key={a} className="flex items-center gap-2">
            <Icon className="size-5 text-primary" strokeWidth={1.5} aria-hidden />
            {AMENITY_LABEL[a]}
          </li>
        );
      })}
    </ul>
  );
}
