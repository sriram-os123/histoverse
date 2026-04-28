import hero from "@/assets/hero-nyc.jpg";
import paris from "@/assets/photo-paris.jpg";
import moon from "@/assets/photo-moon.jpg";
import train from "@/assets/photo-train.jpg";
import jazz from "@/assets/photo-jazz.jpg";
import bridge from "@/assets/photo-bridge.jpg";
import suffrage from "@/assets/photo-suffrage.jpg";
import flight from "@/assets/photo-flight.jpg";
import berlin from "@/assets/photo-berlin.jpg";

const map: Record<string, string> = {
  "hero-nyc.jpg": hero,
  "photo-paris.jpg": paris,
  "photo-moon.jpg": moon,
  "photo-train.jpg": train,
  "photo-jazz.jpg": jazz,
  "photo-bridge.jpg": bridge,
  "photo-suffrage.jpg": suffrage,
  "photo-flight.jpg": flight,
  "photo-berlin.jpg": berlin,
};

export function resolveImage(key: string): string {
  return map[key] ?? key;
}

export function formatPrice(cents: number): string {
  return `$${(cents / 100).toFixed(0)}`;
}

export const CATEGORIES = [
  "Wars",
  "Independence Movements",
  "Ancient Civilizations",
  "Political Events",
  "Inventions",
  "Sports History",
  "Architecture",
  "Royal Families",
  "Famous Personalities",
  "World Events",
] as const;

export type Photo = {
  id: string;
  title: string;
  description: string | null;
  image_url: string;
  year: number | null;
  date_taken: string | null;
  location: string | null;
  era: string | null;
  category: string | null;
  country: string | null;
  photographer: string | null;
  source: string | null;
  price_cents: number;
  featured: boolean;
  popularity: number;
  download_url: string | null;
};
