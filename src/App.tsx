import { Component, type ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import {
  ArrowRight,
  Compass,
  Globe,
  Heart,
  Languages,
  LogIn,
  LogOut,
  MapPin,
  Menu,
  Plane,
  Search,
  Star,
  User,
  X,
} from 'lucide-react';
import { auth, authFetch, logOut, optionalAuthFetch, signInWithGoogle } from './lib/firebase.ts';
import type {
  Airport,
  BudgetLevel,
  CitySummary,
  Country,
  FlightItem,
  GuideProfile,
  LanguageCode,
  Region,
  ReviewItem,
  TravelerType,
  UserAccount,
} from './types.ts';
import { formatCompactCurrency, formatDateShort } from './utils/format.ts';
import { SafeImage } from './components/SafeImage.tsx';
import { PakistanMap } from './components/PakistanMap.tsx';
import { CityDetailView } from './components/CityDetailView.tsx';
import { FlightSearchView } from './components/FlightSearchView.tsx';
import { BookingModal } from './components/BookingModal.tsx';
import { MyTripsAndChatView } from './components/MyTripsAndChatView.tsx';
import { GuidesView } from './components/GuidesView.tsx';
import { ProfileOnboardingModal } from './components/ProfileOnboardingModal.tsx';
import { AdminDashboardView } from './components/AdminDashboardView.tsx';

class AppErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center space-y-4">
          <h1 className="text-2xl font-bold text-[#0B3C5D]">Something went wrong</h1>
          <p className="text-sm text-[#37474F]">Please refresh the page to continue exploring SafarPakistan.</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-[#2E7D32] text-white text-sm font-medium rounded-lg"
          >
            Reload Application
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

type ActiveView = 'home' | 'city' | 'flights' | 'guides' | 'trips' | 'admin';

export default function App() {
  const [fbUser, setFbUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [countries, setCountries] = useState<Country[]>([]);
  const [airports, setAirports] = useState<Airport[]>([]);
  const [cities, setCities] = useState<CitySummary[]>([]);
  const [guides, setGuides] = useState<GuideProfile[]>([]);
  const [allFlights, setAllFlights] = useState<FlightItem[]>([]);
  const [recentReviews, setRecentReviews] = useState<ReviewItem[]>([]);
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);
  const [wishlistIds, setWishlistIds] = useState<number[]>([]);
  const [loadingBootstrap, setLoadingBootstrap] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  // Navigation & active views
  const [view, setView] = useState<ActiveView>('home');
  const [selectedCitySlug, setSelectedCitySlug] = useState<string>('hunza');
  const [flightTargetIata, setFlightTargetIata] = useState<string>('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Perspective & Language state (synced with signed-in user when logged in)
  const [guestTravelerType, setGuestTravelerType] = useState<TravelerType>('Pakistani');
  const [guestCountry, setGuestCountry] = useState<string>('United Kingdom');
  const [language, setLanguage] = useState<LanguageCode>('en');

  // Home Explorer filters
  const [searchQuery, setSearchQuery] = useState('');
  const [regionFilter, setRegionFilter] = useState<'All' | Region>('All');
  const [budgetFilter, setBudgetFilter] = useState<'All' | BudgetLevel>('All');
  const [seasonFilter, setSeasonFilter] = useState<'All' | 'Spring' | 'Summer' | 'Autumn' | 'Winter'>('All');
  const [daysFilter, setDaysFilter] = useState<'All' | 'short' | 'long'>('All');
  const [wishlistOnly, setWishlistOnly] = useState(false);

  // Modals
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [bookingConfig, setBookingConfig] = useState<{
    cityId?: number;
    guideId?: number;
    flightId?: number;
    budgetLevel?: BudgetLevel;
    days?: number;
    persons?: number;
  } | null>(null);
  const [chatTargetBookingId, setChatTargetBookingId] = useState<number | null>(null);

  const loadBootstrap = useCallback(async () => {
    try {
      const [bootRes, flightsRes] = await Promise.all([
        optionalAuthFetch('/api/bootstrap'),
        fetch('/api/flights?mode=all'),
      ]);
      if (bootRes.ok) {
        const data = await bootRes.json();
        setCountries(data.countries ?? []);
        setAirports(data.airports ?? []);
        setCities(data.cities ?? []);
        setGuides(data.guides ?? []);
        setRecentReviews(data.recentReviews ?? []);
        setCurrentUser(data.currentUser ?? null);
        setWishlistIds(data.wishlistCityIds ?? []);
        if (data.currentUser) {
          setLanguage(data.currentUser.preferredLanguage === 'ur' ? 'ur' : 'en');
          if (!data.currentUser.onboardingCompleted) {
            setShowProfileModal(true);
          }
        }
      }
      if (flightsRes.ok) {
        const fData = await flightsRes.json();
        setAllFlights(fData.flights ?? []);
      }
    } finally {
      setLoadingBootstrap(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFbUser(user);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (authReady) {
      loadBootstrap();
    }
  }, [authReady, fbUser?.uid, loadBootstrap]);

  const effectiveTravelerType: TravelerType = currentUser ? currentUser.travelerType : guestTravelerType;
  const effectiveCountry: string = currentUser
    ? currentUser.country
    : guestTravelerType === 'Pakistani'
      ? 'Pakistan'
      : guestCountry;

  const countryInfo = countries.find((c) => c.name === effectiveCountry);

  const filteredCities = useMemo(() => {
    return cities.filter((city) => {
      if (regionFilter !== 'All' && city.region !== regionFilter) return false;
      if (budgetFilter !== 'All' && city.budgetTier !== budgetFilter) return false;
      if (daysFilter === 'short' && city.recommendedDays > 3) return false;
      if (daysFilter === 'long' && city.recommendedDays < 4) return false;
      if (wishlistOnly && !wishlistIds.includes(city.id)) return false;

      if (seasonFilter !== 'All') {
        const s = city.bestSeason.toLowerCase();
        if (seasonFilter === 'Spring' && !s.includes('march') && !s.includes('april') && !s.includes('year-round')) return false;
        if (seasonFilter === 'Summer' && !s.includes('may') && !s.includes('june') && !s.includes('july') && !s.includes('year-round')) return false;
        if (seasonFilter === 'Autumn' && !s.includes('sept') && !s.includes('oct') && !s.includes('year-round')) return false;
        if (seasonFilter === 'Winter' && !s.includes('nov') && !s.includes('dec') && !s.includes('jan') && !s.includes('feb') && !s.includes('year-round')) return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        return (
          city.name.toLowerCase().includes(q) ||
          city.region.toLowerCase().includes(q) ||
          city.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [cities, regionFilter, budgetFilter, seasonFilter, daysFilter, wishlistOnly, wishlistIds, searchQuery]);

  async function handleSignIn() {
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in could not be completed');
    }
  }

  async function handleSignOut() {
    await logOut();
    setCurrentUser(null);
    setWishlistIds([]);
    if (view === 'admin') setView('home');
  }

  async function handleToggleWishlist(cityId: number) {
    if (!currentUser) {
      handleSignIn();
      return;
    }
    const res = await authFetch('/api/wishlist/toggle', {
      method: 'POST',
      body: JSON.stringify({ cityId }),
    });
    if (res.ok) {
      const data = await res.json();
      setWishlistIds((prev) =>
        data.saved ? [...prev, cityId] : prev.filter((id) => id !== cityId),
      );
    }
  }

  function openCityDetail(slug: string) {
    setSelectedCitySlug(slug);
    setView('city');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <AppErrorBoundary>
      <div className="min-h-screen flex flex-col bg-white text-[#37474F]">
        {/* Sticky 3-Zone Top Bar Contract */}
        <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
            {/* Zone 1: Single-line Brand wordmark */}
            <button
              type="button"
              onClick={() => {
                setView('home');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="text-xl font-bold tracking-tight text-[#2E7D32] whitespace-nowrap shrink-0 font-display"
            >
              SafarPakistan
            </button>

            {/* Zone 2: 4–5 concise single-line nav links */}
            <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#37474F]">
              <button
                type="button"
                onClick={() => setView('home')}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#2E7D32] ${
                  view === 'home' || view === 'city' ? 'text-[#2E7D32] font-semibold' : ''
                }`}
              >
                Destinations
              </button>
              <button
                type="button"
                onClick={() => setView('flights')}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#2E7D32] ${
                  view === 'flights' ? 'text-[#2E7D32] font-semibold' : ''
                }`}
              >
                Flights
              </button>
              <button
                type="button"
                onClick={() => setView('guides')}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#2E7D32] ${
                  view === 'guides' ? 'text-[#2E7D32] font-semibold' : ''
                }`}
              >
                Guides
              </button>
              <button
                type="button"
                onClick={() => setView('trips')}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#2E7D32] ${
                  view === 'trips' ? 'text-[#2E7D32] font-semibold' : ''
                }`}
              >
                My Trips
              </button>
              {currentUser?.role === 'admin' && (
                <button
                  type="button"
                  onClick={() => setView('admin')}
                  className={`whitespace-nowrap shrink-0 transition-colors hover:text-[#2E7D32] ${
                    view === 'admin' ? 'text-[#2E7D32] font-semibold' : ''
                  }`}
                >
                  Admin
                </button>
              )}
            </nav>

            {/* Zone 3: 1 Primary Action */}
            <div className="flex items-center gap-3 shrink-0">
              {currentUser ? (
                <button
                  type="button"
                  onClick={() => setShowProfileModal(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#2E7D32] hover:bg-[#1B5E20] text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <User className="w-3.5 h-3.5" />
                  <span className="max-w-[110px] truncate">{currentUser.name}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSignIn}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#2E7D32] hover:bg-[#1B5E20] text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  Sign In
                </button>
              )}

              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                aria-label="Toggle navigation menu"
                className="md:hidden p-2 text-[#0B3C5D] rounded-lg"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Mobile Drawer */}
          {mobileMenuOpen && (
            <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 flex flex-wrap gap-3 text-sm font-medium">
              {([
                ['home', 'Destinations'],
                ['flights', 'Flights'],
                ['guides', 'Guides'],
                ['trips', 'My Trips'],
                ...(currentUser?.role === 'admin' ? [['admin', 'Admin']] : []),
              ] as Array<[ActiveView, string]>).map(([k, lbl]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setView(k);
                    setMobileMenuOpen(false);
                  }}
                  className={`px-3 py-1.5 rounded-lg ${view === k ? 'bg-[#E8F5E9] text-[#1B5E20]' : 'text-[#37474F]'}`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          )}
        </header>

        {authError && (
          <div className="bg-red-50 border-b border-red-200 px-4 py-2 text-center text-xs text-red-700">
            {authError}
          </div>
        )}

        <main className="flex-1">
          {view === 'home' && (
            <div>
              {/* Hero Banner */}
              <section className="relative bg-[#0B3C5D] text-white overflow-hidden">
                <div className="relative min-h-[460px] sm:min-h-[510px] flex items-center">
                  <SafeImage
                    src="/src/assets/images/hero_hunza_karakoram_1797067426057.jpg"
                    alt="Attabad Lake and Karakoram peaks in Hunza Valley Pakistan"
                    fallbackLabel="Discover Pakistan"
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-r from-[#0B3C5D]/92 via-[#0B3C5D]/65 to-[#0B3C5D]/25" />

                  <div className="relative max-w-6xl mx-auto px-4 sm:px-6 py-14 w-full space-y-6">
                    <div className="max-w-2xl space-y-4">
                      <div className="text-xs sm:text-sm font-medium text-[#E1F2FB]">
                        16 Destinations · Domestic &amp; International Flights · Verified Local Guides
                      </div>
                      <h1
                        className={`text-4xl sm:text-5xl font-bold tracking-tight text-balance leading-[1.12] ${
                          language === 'ur' ? 'font-urdu' : ''
                        }`}
                      >
                        {language === 'ur'
                          ? 'پاکستان کے حسین مناظر دریافت کریں اور اپنا سفر بُک کریں'
                          : 'Discover Pakistan’s Peaks, Valleys & Heritage Cities'}
                      </h1>
                      <p className="text-sm sm:text-base text-white/90 max-w-xl leading-relaxed">
                        {language === 'ur'
                          ? 'ہنزہ اور اسکردو سے لے کر کوئٹہ، پشاور، ٹیکسلا، ملتان اور گوادر تک مکمل سفری منصوبہ بندی، پروازیں اور تصدیق شدہ گائیڈز۔'
                          : 'Plan day-wise itineraries, compare budgets in PKR or USD, search domestic and arrival flights, and book trips with verified local guides.'}
                      </p>
                    </div>

                    {/* Hero Search & Primary Action */}
                    <div className="bg-white rounded-xl p-2 max-w-2xl flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shadow-lg">
                      <div className="flex items-center gap-2.5 px-3 flex-1">
                        <Search className="w-4 h-4 text-slate-400 shrink-0" />
                        <input
                          type="search"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Search Hunza, Quetta, Peshawar, Taxila, Multan, Lahore..."
                          className="w-full py-2 text-sm text-[#0B3C5D] placeholder:text-slate-400 focus:outline-none"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setBookingConfig({ cityId: cities[0]?.id })}
                        className="px-5 py-2.5 bg-[#F9A825] hover:bg-[#e59714] text-[#0B3C5D] text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
                      >
                        Book Now
                      </button>
                    </div>
                  </div>
                </div>
              </section>

              {/* Perspective & Language Utility Ribbon (Below the Header) */}
              <section className="bg-[#E8F5E9]/70 border-b border-[#2E7D32]/15">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-4 text-xs">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-semibold text-[#0B3C5D]">Traveler Mode:</span>
                    {currentUser ? (
                      <button
                        type="button"
                        onClick={() => setShowProfileModal(true)}
                        className="text-[#1B5E20] font-medium hover:underline"
                      >
                        {currentUser.travelerType} ({currentUser.country}) — Change in Profile
                      </button>
                    ) : (
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1 p-0.5 bg-white border border-slate-200 rounded-lg">
                          <button
                            type="button"
                            onClick={() => setGuestTravelerType('Pakistani')}
                            className={`px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap ${
                              guestTravelerType === 'Pakistani' ? 'bg-[#2E7D32] text-white' : 'text-[#37474F]'
                            }`}
                          >
                            Pakistani (PKR)
                          </button>
                          <button
                            type="button"
                            onClick={() => setGuestTravelerType('Foreign')}
                            className={`px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap ${
                              guestTravelerType === 'Foreign' ? 'bg-[#0277BD] text-white' : 'text-[#37474F]'
                            }`}
                          >
                            Foreign (PKR + USD)
                          </button>
                        </div>

                        {guestTravelerType === 'Foreign' && (
                          <select
                            aria-label="Select visitor country"
                            value={guestCountry}
                            onChange={(e) => setGuestCountry(e.target.value)}
                            className="px-2.5 py-1 bg-white border border-slate-300 rounded-lg text-xs text-[#0B3C5D]"
                          >
                            {countries
                              .filter((c) => c.name !== 'Pakistan')
                              .map((c) => (
                                <option key={c.id} value={c.name}>
                                  {c.name}
                                </option>
                              ))}
                          </select>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setLanguage((l) => (l === 'en' ? 'ur' : 'en'))}
                      className="inline-flex items-center gap-1.5 px-3 py-1 bg-white border border-slate-200 hover:border-[#2E7D32] rounded-lg text-[#0B3C5D] font-medium whitespace-nowrap"
                    >
                      <Languages className="w-3.5 h-3.5 text-[#2E7D32]" />
                      {language === 'en' ? 'اردو / Urdu' : 'English'}
                    </button>

                    {currentUser && (
                      <button
                        type="button"
                        onClick={handleSignOut}
                        className="inline-flex items-center gap-1 text-slate-600 hover:text-red-700 font-medium whitespace-nowrap"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Log Out
                      </button>
                    )}
                  </div>
                </div>
              </section>

              <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-16">
                {/* Foreign Visitor Visa & Embassy Guidance Note */}
                {effectiveTravelerType === 'Foreign' && countryInfo && (
                  <section className="bg-[#E1F2FB] border border-[#0277BD]/25 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="text-xs font-semibold text-[#0277BD] flex items-center gap-1.5">
                        <Globe className="w-4 h-4" />
                        International Visitor Travel Guidance · {countryInfo.name}
                      </div>
                      <p className="text-xs sm:text-sm text-[#0B3C5D]">{countryInfo.visaGuidance}</p>
                      <p className="text-xs text-[#37474F]">{countryInfo.embassyContact}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setView('flights')}
                      className="px-4 py-2 bg-[#0277BD] hover:bg-[#0B3C5D] text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 self-start md:self-center"
                    >
                      Search Arrival Flights
                    </button>
                  </section>
                )}

                {/* Popular Destinations & Filters */}
                <section className="space-y-6">
                  <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                    <div>
                      <h2 className="text-3xl font-bold text-[#0B3C5D] tracking-tight">
                        {language === 'ur' ? 'مقبول سیاحتی مقامات' : 'Explore All 16 Destinations'}
                      </h2>
                      <p className="text-sm text-slate-500 mt-1">
                        Filter by region (including West for Quetta &amp; Balochistan), budget tier, season, or duration
                      </p>
                    </div>
                    <div className="text-xs text-slate-500 tabular-nums">
                      Showing {filteredCities.length} of {cities.length} destinations
                    </div>
                  </div>

                  {/* Filter Controls */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-slate-200">
                    <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
                      {(['All', 'North', 'Central', 'South', 'West'] as const).map((reg) => (
                        <button
                          key={reg}
                          type="button"
                          onClick={() => setRegionFilter(reg)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                            regionFilter === reg ? 'bg-[#2E7D32] text-white' : 'text-[#37474F] hover:text-[#0B3C5D]'
                          }`}
                        >
                          {reg}
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        aria-label="Filter by budget level"
                        value={budgetFilter}
                        onChange={(e) => setBudgetFilter(e.target.value as 'All' | BudgetLevel)}
                        className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-[#0B3C5D]"
                      >
                        <option value="All">Any Budget</option>
                        <option value="Economy">Economy</option>
                        <option value="Standard">Standard</option>
                        <option value="Luxury">Luxury</option>
                      </select>

                      <select
                        aria-label="Filter by season"
                        value={seasonFilter}
                        onChange={(e) => setSeasonFilter(e.target.value as typeof seasonFilter)}
                        className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-[#0B3C5D]"
                      >
                        <option value="All">Any Season</option>
                        <option value="Spring">Spring (Mar–Apr)</option>
                        <option value="Summer">Summer (May–Aug)</option>
                        <option value="Autumn">Autumn (Sep–Oct)</option>
                        <option value="Winter">Winter (Nov–Feb)</option>
                      </select>

                      <select
                        aria-label="Filter by trip days"
                        value={daysFilter}
                        onChange={(e) => setDaysFilter(e.target.value as typeof daysFilter)}
                        className="px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs text-[#0B3C5D]"
                      >
                        <option value="All">Any Duration</option>
                        <option value="short">2–3 Days</option>
                        <option value="long">4–5 Days</option>
                      </select>

                      {currentUser && (
                        <button
                          type="button"
                          onClick={() => setWishlistOnly((w) => !w)}
                          className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
                            wishlistOnly
                              ? 'bg-[#F9A825] border-[#F9A825] text-[#0B3C5D]'
                              : 'bg-white border-slate-300 text-[#37474F]'
                          }`}
                        >
                          <Heart className={`w-3.5 h-3.5 ${wishlistOnly ? 'fill-current' : ''}`} />
                          Saved ({wishlistIds.length})
                        </button>
                      )}
                    </div>
                  </div>

                  {/* City Cards Grid */}
                  {loadingBootstrap ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {[1, 2, 3, 4, 5, 6].map((n) => (
                        <div key={n} className="h-80 bg-slate-100 rounded-xl animate-pulse" />
                      ))}
                    </div>
                  ) : filteredCities.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
                      <Compass className="w-8 h-8 text-[#0277BD] mx-auto" />
                      <p className="text-sm text-[#37474F]">No destinations match those filters.</p>
                      <button
                        type="button"
                        onClick={() => {
                          setRegionFilter('All');
                          setBudgetFilter('All');
                          setSeasonFilter('All');
                          setDaysFilter('All');
                          setSearchQuery('');
                          setWishlistOnly(false);
                        }}
                        className="px-4 py-2 bg-[#2E7D32] text-white text-xs font-medium rounded-lg"
                      >
                        Reset All Filters
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {filteredCities.map((city) => {
                        const isSaved = wishlistIds.includes(city.id);
                        return (
                          <article
                            key={city.id}
                            className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md"
                          >
                            <div className="relative h-48 bg-slate-100 overflow-hidden">
                              <button
                                type="button"
                                onClick={() => openCityDetail(city.slug)}
                                className="block w-full h-full text-left"
                              >
                                <SafeImage
                                  src={city.coverImage}
                                  alt={`${city.name} travel destination`}
                                  fallbackLabel={city.name}
                                  className="w-full h-full object-cover"
                                />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleWishlist(city.id)}
                                aria-label={`Save ${city.name} to wishlist`}
                                className={`absolute top-3 right-3 p-2 rounded-lg transition-colors ${
                                  isSaved
                                    ? 'bg-[#F9A825] text-[#0B3C5D]'
                                    : 'bg-white/90 hover:bg-white text-[#0B3C5D]'
                                }`}
                              >
                                <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                              </button>
                            </div>

                            <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                              <div className="space-y-2">
                                <div className="text-xs text-slate-500 flex items-center gap-1.5">
                                  <span className="font-medium text-[#0277BD]">{city.region}</span>
                                  <span aria-hidden="true">·</span>
                                  <span>{city.recommendedDays} Days</span>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono-tabular">{city.nearestAirport?.iataCode ?? 'ISB'}</span>
                                  {city.isNew && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="text-[#2E7D32] font-semibold">New Route</span>
                                    </>
                                  )}
                                </div>

                                <h3 className="text-xl font-semibold text-[#0B3C5D]">
                                  <button
                                    type="button"
                                    onClick={() => openCityDetail(city.slug)}
                                    className="hover:text-[#2E7D32] transition-colors text-left"
                                  >
                                    {language === 'ur' && city.nameUr ? `${city.nameUr} · ${city.name}` : city.name}
                                  </button>
                                </h3>

                                <p className="text-sm text-[#37474F] line-clamp-2 leading-relaxed">
                                  {language === 'ur' && city.descriptionUr ? city.descriptionUr : city.description}
                                </p>
                              </div>

                              <div className="flex items-center justify-between border-t border-slate-100 pt-3 gap-2">
                                <div>
                                  <div className="text-[11px] text-slate-500">From / day</div>
                                  <div className="text-sm font-bold font-mono-tabular text-[#2E7D32]">
                                    {formatCompactCurrency(city.economyDailyPkr, effectiveTravelerType)}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => openCityDetail(city.slug)}
                                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#E8F5E9] hover:bg-[#2E7D32] text-[#1B5E20] hover:text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap"
                                >
                                  Explore
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </section>

                {/* Interactive Regional Route Map */}
                {cities.length > 0 && (
                  <section className="space-y-4">
                    <div>
                      <h2 className="text-2xl font-bold text-[#0B3C5D]">Interactive Destination &amp; Airport Map</h2>
                      <p className="text-sm text-slate-500">Explore geographic regions and flight hubs across Pakistan</p>
                    </div>
                    <PakistanMap
                      cities={cities}
                      selectedSlug={selectedCitySlug}
                      onSelectCity={(slug) => openCityDetail(slug)}
                    />
                  </section>
                )}

                {/* Top Guides & Latest Reviews */}
                <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                  <div className="lg:col-span-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-2xl font-bold text-[#0B3C5D]">Top Verified Guides</h2>
                      <button
                        type="button"
                        onClick={() => setView('guides')}
                        className="text-xs font-semibold text-[#0277BD] hover:underline"
                      >
                        View All Guides
                      </button>
                    </div>
                    <div className="space-y-3">
                      {guides.slice(0, 4).map((g) => (
                        <div key={g.id} className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-4">
                          <div className="space-y-1">
                            <div className="font-semibold text-[#0B3C5D] flex items-center gap-2">
                              <span>{g.name}</span>
                              <span className="text-xs text-[#F9A825] inline-flex items-center gap-0.5 tabular-nums">
                                <Star className="w-3.5 h-3.5 fill-current" /> {g.rating.toFixed(1)}
                              </span>
                            </div>
                            <div className="text-xs text-slate-500">
                              {g.citiesCovered} · {g.languages}
                            </div>
                          </div>
                          <div className="text-right shrink-0 space-y-1">
                            <div className="text-xs font-mono-tabular font-semibold text-[#2E7D32]">
                              {formatCompactCurrency(g.feePerDay, effectiveTravelerType)}/d
                            </div>
                            <button
                              type="button"
                              onClick={() => setBookingConfig({ guideId: g.id, cityId: cities[0]?.id })}
                              className="text-xs font-semibold text-[#0277BD] hover:underline"
                            >
                              Hire Guide
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="lg:col-span-6 space-y-4">
                    <h2 className="text-2xl font-bold text-[#0B3C5D]">Latest Traveler Reviews</h2>
                    <div className="space-y-3">
                      {recentReviews.slice(0, 4).map((rev) => (
                        <div key={rev.id} className="bg-[#E8F5E9]/50 border border-[#2E7D32]/15 rounded-xl p-4 space-y-1.5">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-[#0B3C5D]">
                              {rev.reviewerName} <span className="font-normal text-slate-500">· {rev.reviewerCountry}</span>
                            </span>
                            <span className="text-[#F9A825] font-semibold flex items-center gap-1 tabular-nums">
                              <Star className="w-3.5 h-3.5 fill-current" /> {rev.rating}.0
                            </span>
                          </div>
                          <p className="text-sm text-[#37474F]">{rev.comment}</p>
                          <div className="text-[11px] text-slate-500 flex items-center justify-between">
                            <span>{rev.cityName ? `Destination: ${rev.cityName}` : 'Guide Review'}</span>
                            <span>{formatDateShort(rev.createdAt)}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>
              </div>
            </div>
          )}

          {view === 'city' && (
            <CityDetailView
              slug={selectedCitySlug}
              travelerType={effectiveTravelerType}
              language={language}
              isSaved={cities.some((c) => c.slug === selectedCitySlug && wishlistIds.includes(c.id))}
              isSignedIn={Boolean(currentUser)}
              isAdmin={currentUser?.role === 'admin'}
              onBack={() => setView('home')}
              onToggleWishlist={handleToggleWishlist}
              onBookCity={(cityId, opts) => setBookingConfig({ cityId, ...opts })}
              onSearchFlightsForAirport={(iata) => {
                setFlightTargetIata(iata);
                setView('flights');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onRequireSignIn={handleSignIn}
            />
          )}

          {view === 'flights' && (
            <FlightSearchView
              cities={cities}
              airports={airports}
              countries={countries}
              travelerType={effectiveTravelerType}
              userCountry={effectiveCountry}
              initialToIata={flightTargetIata}
              onSelectFlightForBooking={(flight, cityId) =>
                setBookingConfig({ cityId: cityId ?? cities[0]?.id, flightId: flight.id })
              }
            />
          )}

          {view === 'guides' && (
            <GuidesView
              currentUser={currentUser}
              travelerType={effectiveTravelerType}
              onHireGuide={(g) => setBookingConfig({ guideId: g.id, cityId: cities[0]?.id })}
              onOpenChat={(bookingId) => {
                setChatTargetBookingId(bookingId);
                setView('trips');
              }}
              onOpenProfileModal={() => setShowProfileModal(true)}
            />
          )}

          {view === 'trips' && (
            <MyTripsAndChatView
              currentUser={currentUser}
              travelerType={effectiveTravelerType}
              isSignedIn={Boolean(currentUser)}
              onRequireSignIn={handleSignIn}
              onStartBooking={() => setBookingConfig({ cityId: cities[0]?.id })}
              initialOpenChatBookingId={chatTargetBookingId}
            />
          )}

          {view === 'admin' && (
            <AdminDashboardView
              travelerType={effectiveTravelerType}
              onRefreshCatalog={loadBootstrap}
            />
          )}
        </main>

        {/* Quiet Deep Forest Footer */}
        <footer className="bg-[#1B5E20] text-white mt-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 sm:grid-cols-3 gap-8 text-sm">
            <div className="space-y-2">
              <div className="text-lg font-bold font-display">SafarPakistan</div>
              <p className="text-xs text-white/80 leading-relaxed">
                Online Travel Planning &amp; Booking Platform across 16 destinations in North, Central, South, and West Pakistan.
              </p>
            </div>
            <div className="space-y-2">
              <div className="font-semibold text-xs text-[#E8F5E9]">Quick Links</div>
              <div className="flex flex-col gap-1.5 text-xs text-white/85">
                <button type="button" onClick={() => setView('home')} className="text-left hover:underline">All 16 Destinations</button>
                <button type="button" onClick={() => setView('flights')} className="text-left hover:underline">Flight Search &amp; Airports</button>
                <button type="button" onClick={() => setView('guides')} className="text-left hover:underline">Verified Local Guides</button>
                <button type="button" onClick={() => setView('trips')} className="text-left hover:underline">My Trips &amp; Invoices</button>
              </div>
            </div>
            <div className="space-y-2 text-xs text-white/85">
              <div className="font-semibold text-[#E8F5E9]">Contact &amp; Helpline</div>
              <div className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" /> Islamabad · Lahore · Karachi · Quetta
              </div>
              <div className="flex items-center gap-1.5">
                <Plane className="w-3.5 h-3.5" /> Tourist Emergency: 1422 · Rescue: 1122
              </div>
              <div className="pt-2 text-white/70">support@safarpakistan.pk</div>
            </div>
          </div>
          <div className="border-t border-white/15 py-4 px-4 text-center text-xs text-white/75">
            SafarPakistan Travel Platform · Sample flight schedules &amp; demo sandbox payments for planning purposes
          </div>
        </footer>

        {/* Modals */}
        {bookingConfig && cities.length > 0 && (
          <BookingModal
            cities={cities}
            guides={guides}
            allFlights={allFlights}
            travelerType={effectiveTravelerType}
            userCountry={effectiveCountry}
            initialCityId={bookingConfig.cityId}
            initialGuideId={bookingConfig.guideId}
            initialFlightId={bookingConfig.flightId}
            initialBudgetLevel={bookingConfig.budgetLevel}
            initialDays={bookingConfig.days}
            initialPersons={bookingConfig.persons}
            isSignedIn={Boolean(currentUser)}
            onRequireSignIn={handleSignIn}
            onClose={() => setBookingConfig(null)}
            onBookingCompleted={(bookingId) => {
              setChatTargetBookingId(bookingId);
            }}
          />
        )}

        {showProfileModal && currentUser && (
          <ProfileOnboardingModal
            user={currentUser}
            countries={countries}
            isMandatoryOnboarding={!currentUser.onboardingCompleted}
            onClose={() => setShowProfileModal(false)}
            onSaved={(updated) => {
              setCurrentUser(updated);
              setLanguage(updated.preferredLanguage);
              loadBootstrap();
            }}
          />
        )}
      </div>
    </AppErrorBoundary>
  );
}
