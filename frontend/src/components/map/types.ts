import type { GeoPoint } from "@/lib/api/types";

export interface MapPinData {
  id: string;
  location: GeoPoint;
  label: string;
}

export interface CampusMapProps {
  /** University main gate: the 2km circle is drawn from here. */
  center: GeoPoint;
  centerLabel?: string;
  radiusM?: number;
  /** Other universities to show (e.g. while a landlord drops a pin). */
  extraCampuses?: { id: string; location: GeoPoint; label: string }[];
  pins?: MapPinData[];
  selectedId?: string | null;
  onSelect?: (id: string | null) => void;
  /** Enables click-to-place for the landlord pin picker. */
  onPick?: (location: GeoPoint) => void;
  /** Single pin for the landlord's property. */
  picked?: GeoPoint | null;
  className?: string;
  /** Accessible summary; the list view is the full equivalent. */
  ariaLabel: string;
}
