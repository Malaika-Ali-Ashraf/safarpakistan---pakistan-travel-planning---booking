import { useEffect, useState } from 'react';
import { Briefcase, CheckCircle2, Globe2, MapPin, Star, Users } from 'lucide-react';
import type { BookingRecord, GuideProfile, TravelerType, UserAccount } from '../types.ts';
import { authFetch } from '../lib/firebase.ts';
import { formatCompactCurrency, formatCurrency, formatDateShort } from '../utils/format.ts';

interface GuidesViewProps {
  currentUser: UserAccount | null;
  travelerType: TravelerType;
  onHireGuide: (guide: GuideProfile) => void;
  onOpenChat: (bookingId: number) => void;
  onOpenProfileModal: () => void;
}

export function GuidesView({
  currentUser,
  travelerType,
  onHireGuide,
  onOpenChat,
  onOpenProfileModal,
}: GuidesViewProps) {
  const [guides, setGuides] = useState<GuideProfile[]>([]);
  const [selectedGuide, setSelectedGuide] = useState<GuideProfile | null>(null);
  const [cityFilter, setCityFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [guideBookings, setGuideBookings] = useState<BookingRecord[]>([]);

  useEffect(() => {
    setLoading(true);
    fetch('/api/guides')
      .then((res) => res.json())
      .then((data) => {
        setGuides(data.guides ?? []);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (currentUser?.role === 'guide') {
      authFetch('/api/bookings')
        .then((res) => res.json())
        .then((data) => {
          const all = (data.bookings ?? []) as BookingRecord[];
          setGuideBookings(all.filter((b) => b.guideId === currentUser.guideProfile?.id));
        })
        .catch(() => {});
    }
  }, [currentUser?.id, currentUser?.role, currentUser?.guideProfile?.id]);

  const filtered = guides.filter((g) => {
    if (!cityFilter.trim()) return true;
    const q = cityFilter.toLowerCase();
    return (
      (g.name ?? '').toLowerCase().includes(q) ||
      g.citiesCovered.toLowerCase().includes(q) ||
      g.languages.toLowerCase().includes(q)
    );
  });

  const totalGuideEarnings = guideBookings
    .filter((b) => b.status !== 'Cancelled')
    .reduce((sum, b) => sum + (currentUser?.guideProfile?.feePerDay ?? 6500) * b.days, 0);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-[#0277BD] flex items-center gap-1.5">
            <Users className="w-4 h-4" />
            Verified Tour Guides &amp; Trip Leaders
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#0B3C5D] tracking-tight">Local Specialists Across Pakistan</h1>
          <p className="text-sm text-[#37474F] max-w-2xl">
            Every guide is admin-verified. Hire a guide inside your booking to unlock direct 1-to-1 planning chat.
          </p>
        </div>

        <input
          type="search"
          value={cityFilter}
          onChange={(e) => setCityFilter(e.target.value)}
          placeholder="Search city, language, or guide..."
          className="px-4 py-2.5 border border-slate-300 rounded-lg text-sm w-full md:w-72"
        />
      </div>

      {/* Guide Dashboard for signed-in guides */}
      {currentUser?.role === 'guide' && (
        <section className="bg-[#E8F5E9]/75 border border-[#2E7D32]/25 rounded-2xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-[#1B5E20]">
                Guide Dashboard · {currentUser.guideProfile?.approved ? 'Approved & Visible' : 'Pending Admin Approval'}
              </div>
              <h2 className="text-xl font-bold text-[#0B3C5D]">Welcome back, {currentUser.name}</h2>
            </div>
            <button
              type="button"
              onClick={onOpenProfileModal}
              className="px-4 py-2 bg-[#2E7D32] hover:bg-[#1B5E20] text-white text-xs font-medium rounded-lg whitespace-nowrap self-start"
            >
              Edit Availability &amp; Fee
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">Assigned Bookings</div>
              <div className="text-2xl font-bold font-mono-tabular text-[#0B3C5D] mt-1">{guideBookings.length}</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">Estimated Guide Earnings</div>
              <div className="text-2xl font-bold font-mono-tabular text-[#2E7D32] mt-1">
                {formatCurrency(totalGuideEarnings, travelerType)}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs text-slate-500">Current Daily Rate</div>
              <div className="text-2xl font-bold font-mono-tabular text-[#0277BD] mt-1">
                {formatCompactCurrency(currentUser.guideProfile?.feePerDay ?? 6500, travelerType)}
              </div>
            </div>
          </div>

          {guideBookings.length > 0 && (
            <div className="space-y-2">
              <div className="text-sm font-semibold text-[#0B3C5D]">Assigned Traveler Trips &amp; Chat Inbox</div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {guideBookings.map((b) => (
                  <div key={b.id} className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-[#0B3C5D]">
                        {b.city?.name} · {b.traveler?.name ?? 'Traveler'}
                      </div>
                      <div className="text-xs text-slate-500">
                        {formatDateShort(b.startDate)} · {b.days} days · {b.status}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenChat(b.id)}
                      className="px-3 py-1.5 bg-[#0277BD] text-white text-xs font-medium rounded-lg whitespace-nowrap"
                    >
                      Open Chat {b.unreadCount > 0 ? `(${b.unreadCount})` : ''}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Public Guides Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-60 bg-slate-100 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((g) => (
            <div key={g.id} className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-[#0B3C5D] text-white flex items-center justify-center font-bold text-base shrink-0">
                      {(g.name ?? 'G')
                        .split(' ')
                        .map((part) => part[0])
                        .slice(0, 2)
                        .join('')}
                    </div>
                    <div>
                      <h2 className="text-lg font-semibold text-[#0B3C5D]">{g.name}</h2>
                      <div className="text-xs text-[#2E7D32] flex items-center gap-1 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Verified · {g.available ? 'Available' : 'Booked'}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-sm font-semibold text-[#F9A825] tabular-nums">
                    <Star className="w-4 h-4 fill-current" />
                    {g.rating.toFixed(1)}
                  </div>
                </div>

                <div className="text-xs text-slate-600 space-y-1">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#0277BD] shrink-0" />
                    <span>{g.citiesCovered}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Globe2 className="w-3.5 h-3.5 text-[#0277BD] shrink-0" />
                    <span>{g.languages}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Briefcase className="w-3.5 h-3.5 text-[#0277BD] shrink-0" />
                    <span>{g.experienceYears} years experience</span>
                  </div>
                </div>

                <p className="text-sm text-[#37474F] leading-relaxed">{g.bio}</p>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-4 gap-2">
                <div>
                  <div className="text-sm font-bold font-mono-tabular text-[#2E7D32]">
                    {formatCompactCurrency(g.feePerDay, travelerType)}
                  </div>
                  <div className="text-[11px] text-slate-500">per day</div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedGuide(g)}
                    className="px-3 py-2 border border-slate-300 hover:border-[#0277BD] text-[#0B3C5D] text-xs font-medium rounded-lg whitespace-nowrap"
                  >
                    Profile
                  </button>
                  <button
                    type="button"
                    onClick={() => onHireGuide(g)}
                    className="px-3.5 py-2 bg-[#F9A825] hover:bg-[#e59714] text-[#0B3C5D] text-xs font-semibold rounded-lg whitespace-nowrap"
                  >
                    Hire Guide
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Guide Profile Drawer/Modal */}
      {selectedGuide && (
        <div className="fixed inset-0 z-50 bg-[#0B3C5D]/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 space-y-5 max-h-[88vh] overflow-y-auto">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-xs font-medium text-[#0277BD]">Verified Guide Profile</div>
                <h3 className="text-2xl font-bold text-[#0B3C5D]">{selectedGuide.name}</h3>
                <div className="text-xs text-slate-500 mt-1">
                  {selectedGuide.experienceYears} yrs experience · {selectedGuide.languages}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedGuide(null)}
                className="text-sm text-slate-500 hover:text-[#0B3C5D] font-medium"
              >
                Close
              </button>
            </div>

            <p className="text-sm text-[#37474F] leading-relaxed">{selectedGuide.bio}</p>

            <div className="bg-[#E8F5E9]/70 rounded-xl p-4 text-sm space-y-1">
              <div className="font-semibold text-[#1B5E20]">Cities Covered: {selectedGuide.citiesCovered}</div>
              <div className="font-mono-tabular text-[#0B3C5D]">
                Daily Fee: {formatCurrency(selectedGuide.feePerDay, travelerType)}
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-sm font-semibold text-[#0B3C5D]">Traveler Reviews</h4>
              {selectedGuide.reviews && selectedGuide.reviews.length > 0 ? (
                selectedGuide.reviews.map((rev) => (
                  <div key={rev.id} className="border border-slate-200 rounded-lg p-3 text-xs space-y-1">
                    <div className="flex justify-between font-semibold text-[#0B3C5D]">
                      <span>{rev.reviewerName} · {rev.reviewerCountry}</span>
                      <span className="text-[#F9A825]">{rev.rating}.0 ★</span>
                    </div>
                    <p className="text-[#37474F]">{rev.comment}</p>
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-500">No reviews submitted yet.</p>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  const target = selectedGuide;
                  setSelectedGuide(null);
                  onHireGuide(target);
                }}
                className="px-5 py-2.5 bg-[#F9A825] hover:bg-[#e59714] text-[#0B3C5D] font-semibold text-sm rounded-lg"
              >
                Hire {selectedGuide.name}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
