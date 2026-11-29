import {
  BusFront,
  Fish,
  Landmark,
  MapPin,
  Mountain,
  Palmtree,
  Route,
  Sunrise,
  Waves,
  type LucideIcon,
} from "lucide-react";
import type { TourSlug } from "@/convex/tourCatalog";

type TourTheme = {
  from: string;
  mid: string;
  to: string;
  coords: string;
  label: string;
  icon: LucideIcon;
};

export const TOUR_THEME: Record<TourSlug, TourTheme> = {
  "cebu-city": {
    from: "#0f2c33",
    mid: "#2f6d67",
    to: "#c9a86a",
    coords: "10.3157° N",
    label: "Cebu City",
    icon: Landmark,
  },
  moalboal: {
    from: "#052b38",
    mid: "#0d6a76",
    to: "#63c4b4",
    coords: "9.9817° N",
    label: "Moalboal",
    icon: Fish,
  },
  badian: {
    from: "#10261f",
    mid: "#2f6a4d",
    to: "#a8cf8d",
    coords: "9.8760° N",
    label: "Badian",
    icon: Mountain,
  },
  oslob: {
    from: "#1a2233",
    mid: "#4b5578",
    to: "#f0b47a",
    coords: "9.4640° N",
    label: "Oslob",
    icon: Sunrise,
  },
  bohol: {
    from: "#123024",
    mid: "#3f7a4f",
    to: "#d7c07a",
    coords: "9.8500° N",
    label: "Bohol",
    icon: Palmtree,
  },
  siquijor: {
    from: "#082a36",
    mid: "#1f7f8a",
    to: "#9fe0d3",
    coords: "9.2140° N",
    label: "Siquijor",
    icon: Waves,
  },
  negros: {
    from: "#14233a",
    mid: "#3a6a86",
    to: "#a9c9d6",
    coords: "9.3065° N",
    label: "Negros Oriental",
    icon: Mountain,
  },
  "combo-package": {
    from: "#1b2a4a",
    mid: "#2f6f8f",
    to: "#e6c187",
    coords: "Multi-island",
    label: "Combo Package",
    icon: Route,
  },
  "private-transport": {
    from: "#20242b",
    mid: "#4d5a6b",
    to: "#bcc7d2",
    coords: "Any route",
    label: "Private Transport",
    icon: BusFront,
  },
};

/** Tours added in the admin portal have no bespoke palette — they use this. */
const FALLBACK_THEME: TourTheme = {
  from: "#08243d",
  mid: "#0b6f9e",
  to: "#22b8cf",
  coords: "Cebu, PH",
  label: "New tour",
  icon: MapPin,
};

export function tourTheme(slug: string): TourTheme {
  return TOUR_THEME[slug as TourSlug] ?? FALLBACK_THEME;
}

export function tourGradient(slug: string) {
  const theme = tourTheme(slug);
  return `linear-gradient(135deg, ${theme.from} 0%, ${theme.mid} 52%, ${theme.to} 100%)`;
}
