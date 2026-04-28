import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { resolveImage, type Photo } from "@/lib/photos";

// Approximate country → equirectangular % coordinates (lon → x, lat → y)
const COUNTRY_COORDS: Record<string, { x: number; y: number }> = {
  USA: { x: 25, y: 38 },
  "United States": { x: 25, y: 38 },
  UK: { x: 47, y: 30 },
  "United Kingdom": { x: 47, y: 30 },
  France: { x: 49, y: 33 },
  Germany: { x: 52, y: 31 },
  Italy: { x: 52, y: 36 },
  Spain: { x: 47, y: 36 },
  Russia: { x: 65, y: 26 },
  China: { x: 75, y: 38 },
  Japan: { x: 84, y: 38 },
  India: { x: 70, y: 45 },
  Brazil: { x: 33, y: 60 },
  Argentina: { x: 32, y: 70 },
  Egypt: { x: 55, y: 44 },
  "South Africa": { x: 55, y: 70 },
  Australia: { x: 84, y: 68 },
  Canada: { x: 23, y: 28 },
  Mexico: { x: 22, y: 48 },
  Greece: { x: 54, y: 37 },
  Turkey: { x: 57, y: 37 },
};

type Props = { photos: Photo[] };

export function WorldMapPhotos({ photos }: Props) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    if (!ref.current) return;
    const obs = new IntersectionObserver(
      ([entry]) => entry.isIntersecting && setVisible(true),
      { threshold: 0.2 }
    );
    obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);

  const pins = photos
    .map((p) => {
      const c = p.country ? COUNTRY_COORDS[p.country] : null;
      return c ? { photo: p, ...c } : null;
    })
    .filter((x): x is { photo: Photo; x: number; y: number } => !!x)
    .slice(0, 14);

  return (
    <div ref={ref} className="relative w-full aspect-[2/1] bg-[color:var(--paper)] overflow-hidden rule-top rule-bottom">
      {/* Map SVG — stylized continents in dotted/stippled style */}
      <svg
        viewBox="0 0 1000 500"
        className="absolute inset-0 w-full h-full"
        preserveAspectRatio="xMidYMid meet"
        aria-hidden
      >
        <defs>
          <pattern id="dots" x="0" y="0" width="6" height="6" patternUnits="userSpaceOnUse">
            <circle cx="1.2" cy="1.2" r="1.2" className="fill-foreground/25" />
          </pattern>
          <pattern id="dots-on" x="0" y="0" width="6" height="6" patternUnits="userSpaceOnUse">
            <circle cx="1.2" cy="1.2" r="1.2" className="fill-foreground/55" />
          </pattern>
        </defs>

        {/* Latitude/longitude grid */}
        <g className="stroke-foreground/10" strokeWidth="0.5" fill="none">
          {Array.from({ length: 9 }).map((_, i) => (
            <line key={`h${i}`} x1="0" y1={(i + 1) * 50} x2="1000" y2={(i + 1) * 50} />
          ))}
          {Array.from({ length: 19 }).map((_, i) => (
            <line key={`v${i}`} x1={(i + 1) * 50} y1="0" x2={(i + 1) * 50} y2="500" />
          ))}
        </g>

        {/* Continent silhouettes (simplified) filled with dot pattern */}
        <g fill="url(#dots)" className="transition-opacity duration-1000" style={{ opacity: visible ? 1 : 0 }}>
          {/* North America */}
          <path d="M120,90 L260,80 L300,140 L280,210 L240,260 L180,270 L150,230 L130,180 Z" />
          {/* South America */}
          <path d="M280,290 L350,280 L370,360 L340,430 L300,440 L280,380 Z" />
          {/* Europe */}
          <path d="M460,110 L560,105 L580,160 L520,180 L470,170 Z" />
          {/* Africa */}
          <path d="M490,200 L600,195 L620,280 L580,370 L540,380 L500,330 L490,260 Z" />
          {/* Asia */}
          <path d="M580,90 L850,85 L880,180 L820,230 L740,220 L660,200 L600,160 Z" />
          {/* India */}
          <path d="M680,210 L730,210 L735,270 L700,275 Z" />
          {/* Southeast Asia / Indonesia */}
          <path d="M780,250 L870,255 L860,290 L790,285 Z" />
          {/* Australia */}
          <path d="M790,330 L900,335 L905,385 L820,395 Z" />
          {/* Greenland */}
          <path d="M380,50 L440,55 L430,110 L390,110 Z" />
        </g>

        {/* Animated arc connections between pins */}
        {visible && pins.length > 1 && (
          <g className="stroke-foreground/30" fill="none" strokeWidth="0.6">
            {pins.slice(0, -1).map((p, i) => {
              const next = pins[i + 1];
              const x1 = (p.x / 100) * 1000;
              const y1 = (p.y / 100) * 500;
              const x2 = (next.x / 100) * 1000;
              const y2 = (next.y / 100) * 500;
              const cx = (x1 + x2) / 2;
              const cy = Math.min(y1, y2) - 40;
              const len = 600;
              return (
                <path
                  key={i}
                  d={`M${x1},${y1} Q${cx},${cy} ${x2},${y2}`}
                  strokeDasharray={len}
                  strokeDashoffset={len}
                  style={{
                    animation: `mapDraw 2.4s ease-out ${0.4 + i * 0.15}s forwards`,
                  }}
                />
              );
            })}
          </g>
        )}
      </svg>

      {/* Photo pins */}
      {pins.map((pin, i) => {
        const isActive = active === pin.photo.id;
        return (
          <Link
            key={pin.photo.id}
            to="/photo/$id"
            params={{ id: pin.photo.id }}
            onMouseEnter={() => setActive(pin.photo.id)}
            onMouseLeave={() => setActive(null)}
            className="absolute group"
            style={{
              left: `${pin.x}%`,
              top: `${pin.y}%`,
              transform: "translate(-50%, -50%)",
              opacity: visible ? 1 : 0,
              transition: `opacity 600ms ease-out ${0.6 + i * 0.12}s, transform 600ms cubic-bezier(.2,.8,.2,1) ${0.6 + i * 0.12}s`,
            }}
          >
            {/* Pulse ring */}
            <span
              className="absolute inset-0 rounded-full border border-foreground/40"
              style={{ animation: `mapPulse 2.4s ease-out ${i * 0.3}s infinite` }}
            />
            {/* Thumbnail */}
            <div
              className={`relative w-12 h-12 md:w-14 md:h-14 overflow-hidden rounded-full border-2 border-paper shadow-[0_4px_14px_rgba(0,0,0,0.18)] transition-transform duration-300 ${isActive ? "scale-150 z-30" : "z-20"}`}
            >
              <img
                src={resolveImage(pin.photo.image_url)}
                alt={pin.photo.title}
                loading="lazy"
                className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition duration-500"
              />
            </div>
            {/* Tooltip */}
            <div
              className={`absolute left-1/2 -translate-x-1/2 top-full mt-2 whitespace-nowrap text-[11px] tabular bg-foreground text-background px-2 py-1 transition-all duration-200 z-40 ${isActive ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-1 pointer-events-none"}`}
            >
              {pin.photo.year} · {pin.photo.country}
            </div>
          </Link>
        );
      })}

      {/* Caption */}
      <div className="absolute bottom-3 left-4 right-4 flex justify-between text-[10px] tabular text-muted-foreground pointer-events-none">
        <span>Fig. II — Geographic Index</span>
        <span>{pins.length} plates · {new Set(pins.map(p => p.photo.country)).size} regions</span>
      </div>

      <style>{`
        @keyframes mapDraw { to { stroke-dashoffset: 0; } }
        @keyframes mapPulse {
          0%   { transform: scale(1);   opacity: 0.6; }
          70%  { transform: scale(2.6); opacity: 0;   }
          100% { transform: scale(2.6); opacity: 0;   }
        }
      `}</style>
    </div>
  );
}
