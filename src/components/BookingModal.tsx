import { useEffect, useState } from 'react';
import { CheckCircle2, CreditCard, Download, Plane, Smartphone, X } from 'lucide-react';
import type {
  BookingRecord,
  BudgetLevel,
  CityDetailPayload,
  CitySummary,
  FlightItem,
  GuideProfile,
  TravelerType,
} from '../types.ts';
import { authFetch } from '../lib/firebase.ts';
import { formatCompactCurrency, formatCurrency } from '../utils/format.ts';
import { downloadBookingInvoicePdf } from '../utils/pdfInvoice.ts';

interface BookingModalProps {
  cities: CitySummary[];
  guides: GuideProfile[];
  allFlights: FlightItem[];
  travelerType: TravelerType;
  userCountry: string;
  initialCityId?: number;
  initialGuideId?: number;
  initialFlightId?: number;
  initialBudgetLevel?: BudgetLevel;
  initialDays?: number;
  initialPersons?: number;
  isSignedIn: boolean;
  onRequireSignIn: () => void;
  onClose: () => void;
  onBookingCompleted: (bookingId: number) => void;
}

export function BookingModal({
  cities,
  guides,
  allFlights,
  travelerType,
  userCountry,
  initialCityId,
  initialGuideId,
  initialFlightId,
  initialBudgetLevel = 'Standard',
  initialDays,
  initialPersons = 2,
  isSignedIn,
  onRequireSignIn,
  onClose,
  onBookingCompleted,
}: BookingModalProps) {
  const defaultCity = cities.find((c) => c.id === initialCityId) ?? cities[0];
  const [cityId, setCityId] = useState<number>(defaultCity?.id ?? 1);
  const [startDate, setStartDate] = useState('2026-06-15');
  const [days, setDays] = useState<number>(initialDays ?? defaultCity?.recommendedDays ?? 3);
  const [persons, setPersons] = useState<number>(initialPersons);
  const [budgetLevel, setBudgetLevel] = useState<BudgetLevel>(initialBudgetLevel);
  const [guideId, setGuideId] = useState<number | ''>(initialGuideId ?? '');
  const [flightId, setFlightId] = useState<number | ''>(initialFlightId ?? '');
  const [returnFlightId, setReturnFlightId] = useState<number | ''>('');
  const [hotelName, setHotelName] = useState('');
  const [transportPref, setTransportPref] = useState('Private Coach / SUV');

  const [cityDetail, setCityDetail] = useState<CityDetailPayload | null>(null);
  const [step, setStep] = useState<'form' | 'payment' | 'confirmed'>('form');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [createdBooking, setCreatedBooking] = useState<BookingRecord | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'JazzCash' | 'Easypaisa' | 'Card'>(
    travelerType === 'Pakistani' ? 'JazzCash' : 'Card',
  );
  const [walletNumber, setWalletNumber] = useState('0300-1234567');
  const [cardLast4, setCardLast4] = useState('4242');

  const selectedCity = cities.find((c) => c.id === cityId) ?? cities[0];

  useEffect(() => {
    if (!selectedCity) return;
    fetch(`/api/cities/${encodeURIComponent(selectedCity.slug)}`)
      .then((r) => r.json())
      .then((data: CityDetailPayload) => {
        setCityDetail(data);
        if (data.hotels.length > 0 && !hotelName) {
          setHotelName(data.hotels[0].name);
        }
      })
      .catch(() => {});
  }, [selectedCity?.slug]);

  const activePlan = cityDetail?.budgetPlans.find((b) => b.level === budgetLevel);
  const dailyBasePerPerson = activePlan
    ? activePlan.hotelCost + activePlan.transportCost + activePlan.foodCost + activePlan.ticketCost
    : selectedCity?.standardDailyPkr ?? 15000;

  const selectedGuide = guides.find((g) => g.id === Number(guideId));
  const outboundFlight = allFlights.find((f) => f.id === Number(flightId));
  const returnFlight = allFlights.find((f) => f.id === Number(returnFlightId));

  const tripPackageTotal = dailyBasePerPerson * days * persons;
  const guideTotal = selectedGuide ? selectedGuide.feePerDay * days : 0;
  const flightTotal = ((outboundFlight?.fare ?? 0) + (returnFlight?.fare ?? 0)) * persons;
  const grandTotal = tripPackageTotal + guideTotal + flightTotal;

  async function handleCreateBooking(e: React.FormEvent) {
    e.preventDefault();
    if (!isSignedIn) {
      onRequireSignIn();
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await authFetch('/api/bookings', {
        method: 'POST',
        body: JSON.stringify({
          cityId,
          startDate,
          days,
          persons,
          budgetLevel,
          guideId: guideId || null,
          flightId: flightId || null,
          returnFlightId: returnFlightId || null,
          hotelName: hotelName || `${budgetLevel} City Hotel`,
          transportPref,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save booking');

      const listRes = await authFetch('/api/bookings');
      const listData = await listRes.json();
      const matched = (listData.bookings as BookingRecord[]).find((b) => b.id === data.booking.id);
      setCreatedBooking(
        matched ?? {
          ...data.booking,
          city: selectedCity,
          guide: selectedGuide ?? null,
          outboundFlight: outboundFlight ?? null,
          returnFlight: returnFlight ?? null,
          payment: data.payment,
          traveler: null,
          unreadCount: 0,
        },
      );
      setStep('payment');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Booking failed');
    } finally {
      setSubmitting(false);
    }
  }

  async function handlePay(simulateFail = false) {
    if (!createdBooking) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await authFetch(`/api/bookings/${createdBooking.id}/pay`, {
        method: 'POST',
        body: JSON.stringify({ method: paymentMethod, simulateFail }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Payment request failed');
      if (data.payment?.status === 'Failed') {
        setCreatedBooking((prev) => (prev ? { ...prev, payment: data.payment } : prev));
        setError('Demo payment declined (test mode). Please retry to complete payment.');
        return;
      }
      setCreatedBooking((prev) => (prev ? { ...prev, payment: data.payment } : prev));
      setStep('confirmed');
      onBookingCompleted(createdBooking.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-[#0B3C5D]/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-slate-200 max-w-3xl w-full max-h-[92vh] overflow-y-auto shadow-xl">
        <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between z-10">
          <div>
            <div className="text-xs font-medium text-[#0277BD]">
              {step === 'form' ? 'Step 1 of 3 · Plan & Price' : step === 'payment' ? 'Step 2 of 3 · Payment Checkout' : 'Step 3 of 3 · Confirmed'}
            </div>
            <h2 className="text-xl font-bold text-[#0B3C5D]">
              {step === 'confirmed' ? 'Trip Booking Confirmed' : `Book Trip to ${selectedCity?.name ?? 'Pakistan'}`}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="p-2 text-slate-500 hover:text-[#0B3C5D] rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {step === 'form' && (
            <form onSubmit={handleCreateBooking} className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block text-xs font-medium text-[#37474F]">
                  Destination City
                  <select
                    value={cityId}
                    onChange={(e) => {
                      const nextId = Number(e.target.value);
                      setCityId(nextId);
                      const nextCity = cities.find((c) => c.id === nextId);
                      if (nextCity) setDays(nextCity.recommendedDays);
                      setHotelName('');
                    }}
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    {cities.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.region})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block text-xs font-medium text-[#37474F]">
                  Start Date
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    required
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </label>

                <label className="block text-xs font-medium text-[#37474F]">
                  Number of Days
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={days}
                    onChange={(e) => setDays(Math.max(1, Math.min(30, Number(e.target.value) || 1)))}
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
                  />
                </label>

                <label className="block text-xs font-medium text-[#37474F]">
                  Number of Travelers
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={persons}
                    onChange={(e) => setPersons(Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="block text-xs font-medium text-[#37474F]">
                  Package Tier
                  <select
                    value={budgetLevel}
                    onChange={(e) => setBudgetLevel(e.target.value as BudgetLevel)}
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="Economy">Economy</option>
                    <option value="Standard">Standard</option>
                    <option value="Luxury">Luxury</option>
                  </select>
                </label>

                <label className="block text-xs font-medium text-[#37474F]">
                  Hotel Preference
                  <select
                    value={hotelName}
                    onChange={(e) => setHotelName(e.target.value)}
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    {cityDetail?.hotels.map((h) => (
                      <option key={h.id} value={h.name}>
                        {h.name} ({h.tier})
                      </option>
                    ))}
                    <option value={`${budgetLevel} Partner Hotel`}>{budgetLevel} Partner Hotel</option>
                  </select>
                </label>

                <label className="block text-xs font-medium text-[#37474F]">
                  Ground Transport
                  <select
                    value={transportPref}
                    onChange={(e) => setTransportPref(e.target.value)}
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="Private SUV / 4x4">Private SUV / 4x4</option>
                    <option value="Executive Motorway Coach">Executive Motorway Coach</option>
                    <option value="Green Line Railway">Green Line Railway</option>
                    <option value="Self-Arranged">Self-Arranged</option>
                  </select>
                </label>
              </div>

              <div className="space-y-3 border-t border-slate-200 pt-4">
                <label className="block text-xs font-medium text-[#37474F]">
                  Optional Verified Local Guide (Unlocks 1-to-1 Chat)
                  <select
                    value={guideId}
                    onChange={(e) => setGuideId(e.target.value ? Number(e.target.value) : '')}
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                  >
                    <option value="">No guide — self-guided trip</option>
                    {guides.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name} · {g.citiesCovered} · {formatCompactCurrency(g.feePerDay, travelerType)}/day
                      </option>
                    ))}
                  </select>
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="block text-xs font-medium text-[#37474F]">
                    Optional Outbound Flight (Sample Fares)
                    <select
                      value={flightId}
                      onChange={(e) => setFlightId(e.target.value ? Number(e.target.value) : '')}
                      className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                    >
                      <option value="">No outbound flight</option>
                      {allFlights.map((fl) => (
                        <option key={fl.id} value={fl.id}>
                          {fl.airline} {fl.flightNo} ({fl.fromAirport?.iataCode} → {fl.toAirport?.iataCode}) · {formatCompactCurrency(fl.fare, travelerType)}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block text-xs font-medium text-[#37474F]">
                    Optional Return Flight (Sample Fares)
                    <select
                      value={returnFlightId}
                      onChange={(e) => setReturnFlightId(e.target.value ? Number(e.target.value) : '')}
                      className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                    >
                      <option value="">No return flight</option>
                      {allFlights.map((fl) => (
                        <option key={fl.id} value={fl.id}>
                          {fl.airline} {fl.flightNo} ({fl.fromAirport?.iataCode} → {fl.toAirport?.iataCode}) · {formatCompactCurrency(fl.fare, travelerType)}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>

              {/* Transparent Live Cost Summary */}
              <div className="bg-[#E8F5E9]/70 border border-[#2E7D32]/20 rounded-xl p-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-600">
                    {budgetLevel} Stay + Transport + Food + Tickets ({days}d × {persons} pax)
                  </span>
                  <span className="font-mono-tabular font-medium text-[#0B3C5D]">{formatCompactCurrency(tripPackageTotal, travelerType)}</span>
                </div>
                {selectedGuide && (
                  <div className="flex justify-between">
                    <span className="text-slate-600">Guide ({selectedGuide.name} × {days} days)</span>
                    <span className="font-mono-tabular font-medium text-[#0B3C5D]">{formatCompactCurrency(guideTotal, travelerType)}</span>
                  </div>
                )}
                {flightTotal > 0 && (
                  <div className="flex justify-between">
                    <span className="text-slate-600">Selected Flights ({persons} passenger(s))</span>
                    <span className="font-mono-tabular font-medium text-[#0B3C5D]">{formatCompactCurrency(flightTotal, travelerType)}</span>
                  </div>
                )}
                <div className="flex justify-between items-baseline border-t border-[#2E7D32]/20 pt-2.5">
                  <span className="font-semibold text-[#0B3C5D]">Total Trip Cost</span>
                  <span className="text-lg font-bold font-mono-tabular text-[#1B5E20]">{formatCurrency(grandTotal, travelerType)}</span>
                </div>
              </div>

              {error && <p className="text-sm text-red-700 font-medium">{error}</p>}

              <div className="flex items-center justify-end gap-3">
                <button type="button" onClick={onClose} className="px-4 py-2.5 text-sm text-slate-600 hover:text-[#0B3C5D]">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 bg-[#F9A825] hover:bg-[#e59714] text-[#0B3C5D] font-semibold text-sm rounded-lg transition-colors disabled:opacity-60"
                >
                  {submitting ? 'Creating Booking...' : isSignedIn ? 'Continue to Payment' : 'Sign In to Book'}
                </button>
              </div>
            </form>
          )}

          {step === 'payment' && createdBooking && (
            <div className="space-y-6">
              <div className="bg-[#E1F2FB]/60 border border-[#0277BD]/20 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-xs text-[#0277BD] font-semibold">
                    Booking #{createdBooking.id} · {selectedCity?.name} ({days}d, {persons} pax)
                  </div>
                  <div className="text-sm text-[#37474F]">
                    Origin Profile: {travelerType} ({userCountry})
                  </div>
                </div>
                <div className="text-lg font-bold font-mono-tabular text-[#0B3C5D]">
                  {formatCurrency(createdBooking.totalCost, travelerType)}
                </div>
              </div>

              <div className="space-y-3">
                <div className="text-sm font-semibold text-[#0B3C5D]">Select Demo Payment Method</div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {(['JazzCash', 'Easypaisa', 'Card'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPaymentMethod(m)}
                      className={`p-3.5 border rounded-xl text-left transition-colors flex items-center gap-2.5 ${
                        paymentMethod === m ? 'border-[#2E7D32] bg-[#E8F5E9]' : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {m === 'Card' ? <CreditCard className="w-4 h-4 text-[#0277BD]" /> : <Smartphone className="w-4 h-4 text-[#2E7D32]" />}
                      <div>
                        <div className="text-sm font-semibold text-[#0B3C5D]">{m}</div>
                        <div className="text-[11px] text-slate-500">
                          {m === 'Card' ? 'Demo Int’l Card' : 'Pakistan Sandbox'}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {paymentMethod === 'Card' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <label className="block text-xs font-medium text-[#37474F]">
                    Card Number (Demo)
                    <input
                      type="text"
                      value={`•••• •••• •••• ${cardLast4}`}
                      onChange={(e) => setCardLast4(e.target.value.slice(-4) || '4242')}
                      className="mt-1 w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm font-mono-tabular"
                    />
                  </label>
                  <label className="block text-xs font-medium text-[#37474F]">
                    Expiry &amp; CVC (Demo)
                    <input
                      type="text"
                      defaultValue="09/28 · 411"
                      className="mt-1 w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm font-mono-tabular"
                    />
                  </label>
                </div>
              ) : (
                <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                  <label className="block text-xs font-medium text-[#37474F]">
                    {paymentMethod} Mobile Account Number
                    <input
                      type="text"
                      value={walletNumber}
                      onChange={(e) => setWalletNumber(e.target.value)}
                      className="mt-1 w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm font-mono-tabular"
                    />
                  </label>
                  <p className="text-xs text-slate-500">
                    Sandbox checkout: no real funds are charged.
                  </p>
                </div>
              )}

              {error && <p className="text-sm text-red-700 font-medium">{error}</p>}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => handlePay(true)}
                  disabled={submitting}
                  className="px-3 py-2 text-xs text-slate-500 hover:text-red-700"
                >
                  Test Failed Payment
                </button>
                <button
                  type="button"
                  onClick={() => handlePay(false)}
                  disabled={submitting}
                  className="px-6 py-2.5 bg-[#2E7D32] hover:bg-[#1B5E20] text-white font-semibold text-sm rounded-lg transition-colors disabled:opacity-60"
                >
                  {submitting ? 'Processing...' : `Pay ${formatCompactCurrency(createdBooking.totalCost, travelerType)}`}
                </button>
              </div>
            </div>
          )}

          {step === 'confirmed' && createdBooking && (
            <div className="space-y-6 text-center py-4">
              <CheckCircle2 className="w-12 h-12 text-[#2E7D32] mx-auto" />
              <div className="space-y-1">
                <h3 className="text-2xl font-bold text-[#0B3C5D]">Booking &amp; Payment Confirmed</h3>
                <p className="text-sm text-[#37474F]">
                  Reference <span className="font-mono-tabular font-semibold">{createdBooking.payment?.referenceCode}</span> · Paid via {createdBooking.payment?.method}
                </p>
              </div>

              <div className="bg-[#E8F5E9]/70 border border-[#2E7D32]/20 rounded-xl p-5 text-left text-sm space-y-2 max-w-lg mx-auto">
                <div className="flex justify-between">
                  <span className="text-slate-600">Destination</span>
                  <span className="font-semibold text-[#0B3C5D]">{selectedCity?.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Dates &amp; Group</span>
                  <span className="font-mono-tabular text-[#0B3C5D]">{startDate} · {days}d · {persons} pax</span>
                </div>
                {createdBooking.outboundFlight && (
                  <div className="flex justify-between items-center">
                    <span className="text-slate-600 flex items-center gap-1"><Plane className="w-3.5 h-3.5" /> Outbound Flight</span>
                    <span className="font-mono-tabular text-[#0B3C5D]">{createdBooking.outboundFlight.flightNo}</span>
                  </div>
                )}
                {createdBooking.returnFlight && (
                  <div className="flex justify-between items-center">
                    <span className="text-slate-600 flex items-center gap-1"><Plane className="w-3.5 h-3.5" /> Return Flight</span>
                    <span className="font-mono-tabular text-[#0B3C5D]">{createdBooking.returnFlight.flightNo}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-[#2E7D32]/20 pt-2">
                  <span className="font-semibold text-[#0B3C5D]">Total Paid</span>
                  <span className="font-mono-tabular font-bold text-[#1B5E20]">{formatCurrency(createdBooking.totalCost, travelerType)}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => downloadBookingInvoicePdf(createdBooking, travelerType)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0277BD] hover:bg-[#0B3C5D] text-white text-sm font-medium rounded-lg transition-colors"
                >
                  <Download className="w-4 h-4" />
                  Download PDF Invoice
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-5 py-2.5 bg-[#2E7D32] hover:bg-[#1B5E20] text-white text-sm font-medium rounded-lg transition-colors"
                >
                  Done
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
