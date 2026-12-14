import { useState } from 'react';
import { MapPin, Plane } from 'lucide-react';
import type { CitySummary } from '../types.ts';

interface PakistanMapProps {
  cities: CitySummary[];
  selectedSlug?: string;
  onSelectCity: (slug: string) => void;
}

// Project Pakistan geographic coordinates (lat 23.5..37.2, lng 60.8..77.5) into 620x520 SVG box
function projectPoint(lat: number, lng: number): { x: number; y: number } {
  const minLng = 60.8;
  const maxLng = 77.6;
  const minLat = 23.8;
  const maxLat = 37.2;
  const x = 40 + ((lng - minLng) / (maxLng - minLng)) * 540;
  const y = 480 - ((lat - minLat) / (maxLat - minLat)) * 440;
  return { x, y };
}

export function PakistanMap({ cities, selectedSlug, onSelectCity }: PakistanMapProps) {
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);
  const activeCity = cities.find((c) => c.slug === (hoveredSlug || selectedSlug)) ?? cities[0];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch bg-white border border-slate-200 rounded-xl p-6">
      <div className="lg:col-span-7 bg-[#E1F2FB]/45 border border-[#0277BD]/15 rounded-lg p-3 relative overflow-hidden">
        <svg viewBox="0 0 620 520" className="w-full h-auto max-h-[430px]" role="img" aria-label="Interactive map of 16 Pakistan travel destinations">
          <defs>
            <linearGradient id="pk-land" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#E8F5E9" />
              <stop offset="100%" stopColor="#C8E6C9" />
            </linearGradient>
          </defs>
          {/* Stylized Pakistan border silhouette */}
          <path
            d="M 105 428 L 72 390 L 145 352 L 190 295 L 235 268 L 245 215 L 315 170 L 348 118 L 415 55 L 485 38 L 535 72 L 510 128 L 468 175 L 478 232 L 420 276 L 378 320 L 348 395 L 298 448 L 240 452 L 175 435 Z"
            fill="url(#pk-land)"
            stroke="#2E7D32"
            strokeWidth="2"
          />
          {/* Subtle Indus River flow line */}
          <path
            d="M 480 95 Q 435 160 390 215 T 330 330 T 268 446"
            fill="none"
            stroke="#0277BD"
            strokeWidth="2.5"
            strokeDasharray="4 4"
            opacity="0.45"
          />
          {/* Flight links from Islamabad / Karachi hubs to active city */}
          {activeCity && (() => {
            const p = projectPoint(activeCity.lat, activeCity.lng);
            const isb = projectPoint(33.6844, 73.0479);
            return (
              <path
                d={`M ${isb.x} ${isb.y} Q ${(isb.x + p.x) / 2} ${Math.min(isb.y, p.y) - 35} ${p.x} ${p.y}`}
                fill="none"
                stroke="#0277BD"
                strokeWidth="1.8"
                strokeDasharray="5 4"
                opacity="0.7"
              />
            );
          })()}

          {cities.map((city) => {
            const { x, y } = projectPoint(city.lat, city.lng);
            const isSelected = activeCity?.slug === city.slug;
            return (
              <g
                key={city.id}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredSlug(city.slug)}
                onMouseLeave={() => setHoveredSlug(null)}
                onClick={() => onSelectCity(city.slug)}
              >
                {isSelected && <circle cx={x} cy={y} r="13" fill="#F9A825" opacity="0.28" />}
                <circle
                  cx={x}
                  cy={y}
                  r={isSelected ? 7 : 5}
                  fill={isSelected ? '#F9A825' : city.region === 'North' ? '#2E7D32' : city.region === 'West' ? '#0B3C5D' : '#0277BD'}
                  stroke="#FFFFFF"
                  strokeWidth="2"
                />
                <text
                  x={x + 9}
                  y={y + 4}
                  fontSize={isSelected ? '11.5' : '9.5'}
                  fontWeight={isSelected ? '700' : '500'}
                  fill="#0B3C5D"
                >
                  {city.name}
                </text>
              </g>
            );
          })}
        </svg>
        <div className="flex flex-wrap items-center gap-4 text-xs text-[#37474F] px-2 pt-2 border-t border-slate-200/70">
          <span>Click any destination pin to inspect coordinates and airport link</span>
          <span className="ml-auto font-mono-tabular text-[#0277BD]">16 Destinations Mapped</span>
        </div>
      </div>

      <div className="lg:col-span-5 flex flex-col justify-between">
        {activeCity && (
          <div className="space-y-4">
            <div className="text-xs text-[#0277BD] font-medium">
              {activeCity.region} Region · {activeCity.recommendedDays} Days Recommended
            </div>
            <h3 className="text-2xl font-semibold text-[#0B3C5D]">
              {activeCity.name} <span className="text-base font-normal text-slate-500 font-urdu">{activeCity.nameUr}</span>
            </h3>
            <p className="text-sm text-[#37474F] leading-relaxed">{activeCity.description}</p>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="bg-[#E8F5E9]/70 rounded-lg p-3">
                <div className="text-xs text-slate-500">Coordinates</div>
                <div className="text-sm font-mono-tabular font-medium text-[#0B3C5D] mt-0.5">
                  {activeCity.lat.toFixed(2)}°N, {activeCity.lng.toFixed(2)}°E
                </div>
              </div>
              <div className="bg-[#E1F2FB]/70 rounded-lg p-3">
                <div className="text-xs text-slate-500">Nearest Airport</div>
                <div className="text-sm font-medium text-[#0B3C5D] mt-0.5 flex items-center gap-1.5">
                  <Plane className="w-3.5 h-3.5 text-[#0277BD]" />
                  <span className="font-mono-tabular">{activeCity.nearestAirport?.iataCode ?? 'ISB'}</span>
                </div>
              </div>
            </div>

            <div className="text-xs text-[#37474F] space-y-1 pt-1">
              <div className="font-medium text-[#0B3C5D]">Weather &amp; Best Time</div>
              <div>{activeCity.weatherTempC}°C · {activeCity.weatherSummary}</div>
              <div className="text-slate-500">Best Season: {activeCity.bestSeason}</div>
            </div>
          </div>
        )}

        {activeCity && (
          <div className="pt-5">
            <button
              type="button"
              onClick={() => onSelectCity(activeCity.slug)}
              className="w-full py-2.5 px-4 bg-[#2E7D32] hover:bg-[#1B5E20] text-white text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <MapPin className="w-4 h-4" />
              Open {activeCity.name} Travel Guide
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
