import { useEffect, useState } from 'react';
import { AlertTriangle, ArrowRight, Globe, Info, Plane } from 'lucide-react';
import type { Airport, CitySummary, Country, FlightItem, TravelerType } from '../types.ts';
import { formatCompactCurrency } from '../utils/format.ts';

interface FlightSearchViewProps {
  cities: CitySummary[];
  airports: Airport[];
  countries: Country[];
  travelerType: TravelerType;
  userCountry: string;
  initialToIata?: string;
  onSelectFlightForBooking: (flight: FlightItem, cityId?: number) => void;
}

export function FlightSearchView({
  cities,
  airports,
  countries,
  travelerType,
  userCountry,
  initialToIata = '',
  onSelectFlightForBooking,
}: FlightSearchViewProps) {
  const [fromIata, setFromIata] = useState(travelerType === 'Foreign' ? 'DXB' : 'KHI');
  const [toIata, setToIata] = useState(initialToIata);
  const [travelDate, setTravelDate] = useState('2026-06-15');
  const [passengers, setPassengers] = useState(1);
  const [flightClass, setFlightClass] = useState<'All' | 'Economy' | 'Business'>('All');
  const [mode, setMode] = useState<'all' | 'domestic' | 'international'>(travelerType === 'Foreign' ? 'all' : 'domestic');
  const [flights, setFlights] = useState<FlightItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (initialToIata) {
      setToIata(initialToIata);
    }
  }, [initialToIata]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams();
    if (fromIata) params.set('from', fromIata);
    if (toIata) params.set('to', toIata);
    if (flightClass !== 'All') params.set('flightClass', flightClass);
    params.set('mode', mode);

    fetch(`/api/flights?${params.toString()}`)
      .then((res) => res.json())
      .then((data) => {
        if (active) setFlights(data.flights ?? []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fromIata, toIata, flightClass, mode]);

  const countryInfo = countries.find((c) => c.name === userCountry);
  const domesticAirports = airports.filter((a) => a.country === 'Pakistan');
  const internationalAirports = airports.filter((a) => a.country !== 'Pakistan');

  const resolveCityForAirport = (airportId?: number) => {
    if (!airportId) return cities[0]?.id;
    return cities.find((c) => c.nearestAirportId === airportId)?.id ?? cities[0]?.id;
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      <div className="space-y-2">
        <div className="text-xs font-semibold text-[#0277BD] flex items-center gap-1.5">
          <Plane className="w-4 h-4" />
          Flight Search &amp; Airport Guide · Sample Schedules &amp; Fares
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold text-[#0B3C5D] tracking-tight text-balance">
          Search Domestic &amp; International Arrival Flights
        </h1>
        <p className="text-sm text-[#37474F] max-w-2xl">
          Compare routes into Pakistan’s major hubs and northern mountain airports. All fares displayed are sample planning rates in{' '}
          {travelerType === 'Foreign' ? 'PKR with USD estimates' : 'PKR'}.
        </p>
      </div>

      {/* Foreign Traveler International Arrival & Visa Guidance */}
      {travelerType === 'Foreign' && (
        <div className="bg-[#E1F2FB] border border-[#0277BD]/25 rounded-xl p-5 space-y-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#0B3C5D]">
            <Globe className="w-4 h-4 text-[#0277BD]" />
            International Arrival Guidance for Travelers from {userCountry}
          </div>
          <p className="text-xs sm:text-sm text-[#37474F] leading-relaxed">
            International flights arrive at <strong>Islamabad (ISB)</strong>, <strong>Lahore (LHE)</strong>, or <strong>Karachi (KHI)</strong>, followed by an onward domestic flight (Skardu, Gilgit, Quetta, Gwadar, Multan, Peshawar) or motorway transfer.
          </p>
          {countryInfo && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 text-xs text-[#37474F]">
              <div className="bg-white/80 rounded-lg p-3">
                <div className="font-semibold text-[#0B3C5D] mb-0.5">Visa &amp; Entry Note</div>
                <div>{countryInfo.visaGuidance}</div>
              </div>
              <div className="bg-white/80 rounded-lg p-3">
                <div className="font-semibold text-[#0B3C5D] mb-0.5">Embassy Contact (General Guidance)</div>
                <div>{countryInfo.embassyContact}</div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Search Controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {([
              ['all', 'All Routes'],
              ['domestic', 'Domestic Pakistan'],
              ['international', 'International Arrivals'],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setMode(key);
                  if (key === 'international') setFromIata('');
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  mode === key ? 'bg-[#2E7D32] text-white' : 'text-[#37474F] hover:text-[#0B3C5D]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              setFromIata('');
              setToIata('');
              setFlightClass('All');
              setMode('all');
            }}
            className="text-xs text-[#0277BD] hover:underline font-medium"
          >
            Show All 25 Sample Flights
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <label className="block text-xs font-medium text-[#37474F]">
            From Airport
            <select
              value={fromIata}
              onChange={(e) => setFromIata(e.target.value)}
              className="mt-1 w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
            >
              <option value="">Any Origin Airport</option>
              <optgroup label="Pakistan Domestic Hubs">
                {domesticAirports.map((a) => (
                  <option key={a.id} value={a.iataCode}>
                    {a.city} ({a.iataCode})
                  </option>
                ))}
              </optgroup>
              <optgroup label="International Origins">
                {internationalAirports.map((a) => (
                  <option key={a.id} value={a.iataCode}>
                    {a.city}, {a.country} ({a.iataCode})
                  </option>
                ))}
              </optgroup>
            </select>
          </label>

          <label className="block text-xs font-medium text-[#37474F]">
            To Airport / Region
            <select
              value={toIata}
              onChange={(e) => setToIata(e.target.value)}
              className="mt-1 w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
            >
              <option value="">Any Destination Airport</option>
              {domesticAirports.map((a) => (
                <option key={a.id} value={a.iataCode}>
                  {a.city} ({a.iataCode})
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs font-medium text-[#37474F]">
            Departure Date
            <input
              type="date"
              value={travelDate}
              onChange={(e) => setTravelDate(e.target.value)}
              className="mt-1 w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
            />
          </label>

          <label className="block text-xs font-medium text-[#37474F]">
            Passengers
            <input
              type="number"
              min={1}
              max={12}
              value={passengers}
              onChange={(e) => setPassengers(Math.max(1, Math.min(12, Number(e.target.value) || 1)))}
              className="mt-1 w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm tabular-nums"
            />
          </label>

          <label className="block text-xs font-medium text-[#37474F]">
            Cabin Class
            <select
              value={flightClass}
              onChange={(e) => setFlightClass(e.target.value as 'All' | 'Economy' | 'Business')}
              className="mt-1 w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
            >
              <option value="All">All Classes</option>
              <option value="Economy">Economy</option>
              <option value="Business">Business</option>
            </select>
          </label>
        </div>
      </div>

      {/* Weather dependence advisory */}
      {(toIata === 'KDU' || toIata === 'GIL' || flights.some((f) => f.toAirport?.isWeatherDependent)) && (
        <div className="flex items-start gap-3 bg-[#E8F5E9] border border-[#2E7D32]/20 rounded-xl p-4 text-xs sm:text-sm text-[#37474F]">
          <AlertTriangle className="w-5 h-5 text-[#F9A825] shrink-0 mt-0.5" />
          <div>
            <strong className="text-[#0B3C5D]">Mountain Flight Weather Notice:</strong> Flights to <strong>Skardu (KDU)</strong> and <strong>Gilgit (GIL)</strong> operate strictly under clear visual flight rules and are frequently delayed or cancelled in bad weather. Plan Karakoram Highway road transfer as backup.
          </div>
        </div>
      )}

      {/* Results List */}
      <div className="space-y-4">
        <div className="flex items-center justify-between text-sm text-slate-500">
          <span>Showing {flights.length} flight option(s) for {travelDate}</span>
          <span className="font-mono-tabular text-xs">Sample Fares · Per Person &amp; Group Total ({passengers} pax)</span>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-28 bg-slate-100 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : flights.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
            <Info className="w-8 h-8 text-[#0277BD] mx-auto" />
            <p className="text-sm text-[#37474F]">No sample flights match that exact pair. Try clearing the origin or selecting All Routes.</p>
            <button
              type="button"
              onClick={() => {
                setFromIata('');
                setToIata('');
                setMode('all');
                setFlightClass('All');
              }}
              className="px-4 py-2 bg-[#2E7D32] text-white text-xs font-medium rounded-lg"
            >
              Reset Flight Filters
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {flights.map((fl) => (
              <div
                key={fl.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-5"
              >
                <div className="space-y-1 min-w-[200px]">
                  <div className="text-xs font-semibold text-[#0277BD]">
                    {fl.airline} · <span className="font-mono-tabular">{fl.flightNo}</span>
                  </div>
                  <div className="text-xs text-slate-500">
                    {fl.flightClass} · {fl.isInternational ? 'International Arrival' : 'Domestic'} · Sample Fare
                  </div>
                  <div className="text-xs text-slate-500">{fl.baggageNote}</div>
                </div>

                <div className="flex items-center gap-6">
                  <div>
                    <div className="text-xl font-bold font-mono-tabular text-[#0B3C5D]">{fl.departureTime}</div>
                    <div className="text-xs font-medium text-slate-600">
                      {fl.fromAirport?.city} ({fl.fromAirport?.iataCode})
                    </div>
                  </div>
                  <div className="flex flex-col items-center text-xs text-slate-500">
                    <span className="font-mono-tabular">{fl.duration}</span>
                    <div className="flex items-center gap-1 my-1">
                      <span className="w-16 border-t border-slate-300" />
                      <ArrowRight className="w-3.5 h-3.5 text-[#0277BD]" />
                    </div>
                    <span>{fl.stops}</span>
                  </div>
                  <div>
                    <div className="text-xl font-bold font-mono-tabular text-[#0B3C5D]">{fl.arrivalTime}</div>
                    <div className="text-xs font-medium text-slate-600">
                      {fl.toAirport?.city} ({fl.toAirport?.iataCode})
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between md:flex-col md:items-end gap-2 border-t md:border-t-0 pt-3 md:pt-0 border-slate-100">
                  <div className="text-right">
                    <div className="text-base font-bold font-mono-tabular text-[#2E7D32]">
                      {formatCompactCurrency(fl.fare * passengers, travelerType)}
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono-tabular">
                      {formatCompactCurrency(fl.fare, travelerType)} / person
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectFlightForBooking(fl, resolveCityForAirport(fl.toAirportId))}
                    className="px-4 py-2 bg-[#F9A825] hover:bg-[#e59714] text-[#0B3C5D] text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
                  >
                    Select &amp; Book Trip
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Nearest Airport Reference Table (PRD Section 5.9) */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 bg-[#E8F5E9]/70 border-b border-slate-200">
          <h2 className="text-lg font-semibold text-[#0B3C5D]">Nearest Airport Reference by Destination</h2>
          <p className="text-xs text-slate-600">Quick planning guide for reaching all 16 destinations</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500 bg-slate-50">
                <th className="py-3 px-4 font-semibold">Destination</th>
                <th className="py-3 px-4 font-semibold">Nearest Airport</th>
                <th className="py-3 px-4 font-semibold">IATA</th>
                <th className="py-3 px-4 font-semibold">Travel Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
              {[
                ['Islamabad, Murree, Taxila, Abbottabad, Mansehra, Naran-Kaghan', 'Islamabad International', 'ISB', 'Main entry for northern trips; motorway transfer onward'],
                ['Lahore', 'Allama Iqbal International', 'LHE', 'Direct flights from major domestic and international cities'],
                ['Karachi', 'Jinnah International', 'KHI', 'Largest international and coastal hub'],
                ['Peshawar, Swat', 'Bacha Khan International', 'PEW', 'Swat reached via Swat Motorway from Peshawar or Islamabad'],
                ['Quetta', 'Quetta International', 'UET', 'Domestic connections across Pakistan'],
                ['Multan', 'Multan International', 'MUX', 'Domestic hubs and Gulf routes'],
                ['Gwadar', 'Gwadar International', 'GWD', 'Coastal flights, mostly from Karachi'],
                ['Skardu', 'Skardu Airport', 'KDU', 'Weather dependent; scenic flights from Islamabad'],
                ['Hunza, Fairy Meadows', 'Gilgit Airport', 'GIL', 'Weather dependent; Karakoram Highway by road is the alternative'],
              ].map(([dest, ap, code, note]) => (
                <tr key={code} className="hover:bg-slate-50/70">
                  <td className="py-3 px-4 font-medium text-[#0B3C5D]">{dest}</td>
                  <td className="py-3 px-4 text-[#37474F]">{ap}</td>
                  <td className="py-3 px-4 font-mono-tabular font-semibold text-[#0277BD]">{code}</td>
                  <td className="py-3 px-4 text-slate-600">{note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
