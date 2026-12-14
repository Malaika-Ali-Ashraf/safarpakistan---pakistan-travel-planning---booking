import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CloudSun,
  Compass,
  Heart,
  Hotel,
  MapPin,
  Plane,
  ShieldAlert,
  Star,
  Train,
  Upload,
  Users,
  Utensils,
  AlertTriangle,
} from 'lucide-react';
import type {
  BudgetLevel,
  CityDetailPayload,
  FlightItem,
  LanguageCode,
  TravelerType,
} from '../types.ts';
import { formatCompactCurrency, formatCurrency, formatDateShort } from '../utils/format.ts';
import { compressImageFile } from '../utils/imageUpload.ts';
import { authFetch } from '../lib/firebase.ts';
import { SafeImage } from './SafeImage.tsx';

interface CityDetailViewProps {
  slug: string;
  travelerType: TravelerType;
  language: LanguageCode;
  isSaved: boolean;
  isSignedIn: boolean;
  isAdmin?: boolean;
  onBack: () => void;
  onToggleWishlist: (cityId: number) => void;
  onBookCity: (cityId: number, options?: { guideId?: number; flightId?: number; budgetLevel?: BudgetLevel; days?: number; persons?: number }) => void;
  onSearchFlightsForAirport: (iataCode: string) => void;
  onRequireSignIn: () => void;
}

export function CityDetailView({
  slug,
  travelerType,
  language,
  isSaved,
  isSignedIn,
  isAdmin = false,
  onBack,
  onToggleWishlist,
  onBookCity,
  onSearchFlightsForAirport,
  onRequireSignIn,
}: CityDetailViewProps) {
  const [detail, setDetail] = useState<CityDetailPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeImageIdx, setActiveImageIdx] = useState(0);

  // Interactive Budget Calculator state
  const [calcLevel, setCalcLevel] = useState<BudgetLevel>('Standard');
  const [calcDays, setCalcDays] = useState<number>(3);
  const [calcPersons, setCalcPersons] = useState<number>(2);

  // Review form state
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewMessage, setReviewMessage] = useState<string | null>(null);

  // Admin inline photo upload state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingUploadTarget, setPendingUploadTarget] = useState<{
    targetType: 'place' | 'food' | 'hotel' | 'gallery';
    targetId?: number;
    caption: string;
  } | null>(null);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [uploadNotice, setUploadNotice] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetch(`/api/cities/${encodeURIComponent(slug)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error('Unable to load destination guide');
        return (await res.json()) as CityDetailPayload;
      })
      .then((data) => {
        if (!active) return;
        setDetail(data);
        setCalcDays(data.city.recommendedDays || 3);
        setActiveImageIdx(0);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load city');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div className="h-72 bg-slate-100 rounded-2xl animate-pulse" />
        <div className="h-8 w-1/3 bg-slate-100 rounded animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="h-44 bg-slate-100 rounded-xl animate-pulse" />
          <div className="h-44 bg-slate-100 rounded-xl animate-pulse" />
          <div className="h-44 bg-slate-100 rounded-xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-4">
        <p className="text-red-700 font-medium">{error ?? 'Destination not found.'}</p>
        <button
          type="button"
          onClick={onBack}
          className="px-4 py-2 bg-[#2E7D32] text-white text-sm font-medium rounded-lg"
        >
          Back to Destinations
        </button>
      </div>
    );
  }

  const { city, nearestAirport, images, places, foodItems, itinerary, budgetPlans, hotels, transportOptions, flights, guides, reviews } = detail;
  const activePlan = budgetPlans.find((b) => b.level === calcLevel) ?? budgetPlans[0];
  const dailyPerPerson = activePlan
    ? activePlan.hotelCost + activePlan.transportCost + activePlan.foodCost + activePlan.ticketCost
    : 12000;
  const estimatedTripTotal = dailyPerPerson * calcDays * calcPersons;

  const activePhoto = images[activeImageIdx] ?? {
    imagePath: city.coverImage,
    caption: city.name,
    altText: city.name,
    credit: 'SafarPakistan Archive',
  };

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isSignedIn) {
      onRequireSignIn();
      return;
    }
    if (!reviewComment.trim()) return;
    setSubmittingReview(true);
    setReviewMessage(null);
    try {
      const res = await authFetch('/api/reviews', {
        method: 'POST',
        body: JSON.stringify({
          cityId: city.id,
          rating: reviewRating,
          comment: reviewComment.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not post review');
      setDetail((prev) => (prev ? { ...prev, reviews: [data.review, ...prev.reviews] } : prev));
      setReviewComment('');
      setReviewMessage('Thank you! Your review is now live.');
    } catch (err) {
      setReviewMessage(err instanceof Error ? err.message : 'Failed to post review');
    } finally {
      setSubmittingReview(false);
    }
  }

  async function handleCardFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !pendingUploadTarget || !detail) return;

    const target = pendingUploadTarget;
    const key = `${target.targetType}-${target.targetId ?? 'new'}`;
    setUploadingKey(key);
    setUploadNotice(null);

    try {
      const compressed = await compressImageFile(file);
      const res = await authFetch('/api/admin/upload-image', {
        method: 'POST',
        body: JSON.stringify({
          cityId: detail.city.id,
          dataUrl: compressed.dataUrl,
          caption: target.caption,
          altText: target.caption,
          credit: 'Uploaded by Admin',
          targetType: target.targetType,
          targetId: target.targetId ?? null,
          setAsCover: false,
        }),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || 'Failed to upload image');

      const nextImgCount = payload.cityImage ? detail.images.length : detail.images.length - 1;
      setDetail((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          places:
            target.targetType === 'place' && target.targetId
              ? prev.places.map((p) => (p.id === target.targetId ? { ...p, image: payload.imagePath } : p))
              : prev.places,
          foodItems:
            target.targetType === 'food' && target.targetId
              ? prev.foodItems.map((f) => (f.id === target.targetId ? { ...f, image: payload.imagePath } : f))
              : prev.foodItems,
          hotels:
            target.targetType === 'hotel' && target.targetId
              ? prev.hotels.map((h) => (h.id === target.targetId ? { ...h, image: payload.imagePath } : h))
              : prev.hotels,
          images: payload.cityImage ? [...prev.images, payload.cityImage] : prev.images,
        };
      });
      if (target.targetType === 'gallery' && payload.cityImage) {
        setActiveImageIdx(Math.max(0, nextImgCount));
      }
      setUploadNotice({ kind: 'success', text: `Updated photo for ${target.caption}.` });
    } catch (err) {
      setUploadNotice({ kind: 'error', text: err instanceof Error ? err.message : 'Upload failed' });
    } finally {
      setUploadingKey(null);
      setPendingUploadTarget(null);
    }
  }

  function triggerCardUpload(
    targetType: 'place' | 'food' | 'hotel' | 'gallery',
    targetId: number | undefined,
    caption: string,
  ) {
    setPendingUploadTarget({ targetType, targetId, caption });
    fileInputRef.current?.click();
  }

  return (
    <div className="pb-16">
      {isAdmin && (
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={handleCardFileSelected}
        />
      )}
      {/* Hero Banner */}
      <section className="relative bg-[#0B3C5D] text-white">
        <div className="relative h-[380px] sm:h-[440px] w-full overflow-hidden">
          <SafeImage
            src={city.coverImage}
            alt={`${city.name} scenic cover`}
            fallbackLabel={city.name}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B3C5D]/95 via-[#0B3C5D]/50 to-[#0B3C5D]/25" />
          <div className="absolute inset-0 max-w-6xl mx-auto px-4 sm:px-6 flex flex-col justify-between py-6">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-2 px-3.5 py-2 bg-white/15 hover:bg-white/25 backdrop-blur-sm text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap"
              >
                <ArrowLeft className="w-4 h-4" />
                All Destinations
              </button>

              <button
                type="button"
                onClick={() => (isSignedIn ? onToggleWishlist(city.id) : onRequireSignIn())}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  isSaved ? 'bg-[#F9A825] text-[#0B3C5D]' : 'bg-white/15 hover:bg-white/25 text-white backdrop-blur-sm'
                }`}
              >
                <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                {isSaved ? 'Saved in Wishlist' : 'Add to Wishlist'}
              </button>
            </div>

            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="max-w-2xl">
                <div className="text-sm text-[#E1F2FB] mb-2">
                  {city.region} Region · {city.recommendedDays} Days Recommended · Airport {nearestAirport?.iataCode ?? 'ISB'}
                </div>
                <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-balance">
                  {language === 'ur' && city.nameUr ? (
                    <span className="font-urdu">{city.nameUr} — {city.name}</span>
                  ) : (
                    <>
                      {city.name} <span className="font-urdu font-normal text-2xl text-white/80 ml-2">{city.nameUr}</span>
                    </>
                  )}
                </h1>
                <p className={`mt-3 text-sm sm:text-base text-white/90 leading-relaxed ${language === 'ur' ? 'font-urdu' : ''}`}>
                  {language === 'ur' && city.descriptionUr ? city.descriptionUr : city.description}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => onBookCity(city.id, { budgetLevel: calcLevel, days: calcDays, persons: calcPersons })}
                  className="px-5 py-3 bg-[#F9A825] hover:bg-[#e59714] text-[#0B3C5D] font-semibold text-sm rounded-lg transition-colors whitespace-nowrap"
                >
                  Book Now
                </button>
                <a
                  href="#city-guides"
                  className="px-4 py-3 bg-white/15 hover:bg-white/25 text-white font-medium text-sm rounded-lg transition-colors whitespace-nowrap"
                >
                  Choose a Guide
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 mt-10 space-y-14">
        {/* Key Travel Snapshot + Weather + Safety */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-[#E8F5E9] border border-[#2E7D32]/15 rounded-xl p-5 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1B5E20]">
              <Calendar className="w-4 h-4" />
              Season &amp; Stay Duration
            </div>
            <div className="text-lg font-semibold text-[#0B3C5D] tabular-nums">{city.recommendedDays} Days Ideal</div>
            <p className="text-xs text-[#37474F] leading-relaxed">Best Season: {city.bestSeason}</p>
          </div>

          <div className="bg-[#E1F2FB] border border-[#0277BD]/15 rounded-xl p-5 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#0277BD]">
              <CloudSun className="w-4 h-4" />
              Live Weather Snapshot
            </div>
            <div className="text-lg font-semibold text-[#0B3C5D] tabular-nums">{city.weatherTempC}°C · {city.weatherSummary}</div>
            <p className="text-xs text-[#37474F]">
              Coordinates: <span className="font-mono-tabular">{city.lat.toFixed(2)}°N, {city.lng.toFixed(2)}°E</span>
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#0B3C5D]">
              <ShieldAlert className="w-4 h-4 text-[#0277BD]" />
              Safety &amp; Emergency
            </div>
            <p className="text-xs text-[#37474F] leading-relaxed">{city.safetyTips}</p>
            <div className="text-xs font-mono-tabular text-[#1B5E20] pt-1">{city.emergencyNumbers}</div>
          </div>
        </section>

        {/* Minimum 5-Image Gallery */}
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h2 className="text-2xl font-semibold text-[#0B3C5D]">Photo Gallery</h2>
              <p className="text-sm text-slate-500">Scenic landmarks and visual highlights of {city.name}</p>
            </div>
            <div className="flex items-center gap-3">
              {isAdmin && (
                <button
                  type="button"
                  disabled={Boolean(uploadingKey)}
                  onClick={() => triggerCardUpload('gallery', undefined, `${city.name} Scenic View`)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0277BD] hover:bg-[#0B3C5D] text-white text-xs font-medium rounded-lg transition-colors disabled:opacity-60"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {uploadingKey === 'gallery-new' ? 'Uploading...' : 'Add Gallery Pic'}
                </button>
              )}
              <span className="text-xs text-slate-500 tabular-nums">{images.length} Curated Images</span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <div className="lg:col-span-8 relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100 h-72 sm:h-96">
              <SafeImage
                src={activePhoto.imagePath}
                alt={activePhoto.altText}
                fallbackLabel={activePhoto.caption}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent p-4 text-white">
                <div className="text-sm font-medium">{activePhoto.caption}</div>
                <div className="text-xs text-white/80">{activePhoto.credit}</div>
              </div>
            </div>

            <div className="lg:col-span-4 grid grid-cols-3 lg:grid-cols-2 gap-3 content-start">
              {images.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`relative rounded-lg overflow-hidden h-24 border-2 transition-all text-left ${
                    idx === activeImageIdx ? 'border-[#2E7D32] ring-2 ring-[#2E7D32]/20' : 'border-transparent hover:border-slate-300'
                  }`}
                >
                  <SafeImage
                    src={img.imagePath}
                    alt={img.altText}
                    fallbackLabel={img.caption}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Famous Places & Things to Do */}
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <h2 className="text-2xl font-semibold text-[#0B3C5D]">Famous Places to Visit</h2>
              <p className="text-sm text-slate-500">Signature landmarks, natural wonders, and heritage monuments</p>
            </div>
            {isAdmin && uploadNotice && (
              <p
                className={`text-xs font-medium ${
                  uploadNotice.kind === 'error' ? 'text-red-700' : 'text-[#1B5E20]'
                }`}
              >
                {uploadNotice.text}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {places.map((place) => {
              const isUploading = uploadingKey === `place-${place.id}`;
              return (
                <div key={place.id} className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
                  <div className="relative h-48 w-full overflow-hidden bg-slate-100">
                    <SafeImage
                      src={place.image}
                      alt={place.name}
                      fallbackLabel={place.name}
                      className="w-full h-full object-cover"
                    />
                    {isAdmin && (
                      <button
                        type="button"
                        disabled={Boolean(uploadingKey)}
                        onClick={() => triggerCardUpload('place', place.id, place.name)}
                        className="absolute top-2.5 right-2.5 inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-[#0B3C5D]/85 hover:bg-[#0B3C5D] text-white text-xs font-medium rounded-lg shadow-sm backdrop-blur-sm transition-colors disabled:opacity-60"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        {isUploading ? 'Uploading...' : 'Upload Pic'}
                      </button>
                    )}
                  </div>
                  <div className="p-5 space-y-2 flex-1">
                    <div className="text-xs text-[#0277BD] font-medium">{place.category}</div>
                    <h3 className="text-lg font-semibold text-[#0B3C5D]">{place.name}</h3>
                    <p className="text-sm text-[#37474F] leading-relaxed">{place.description}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="bg-[#E8F5E9]/60 border border-[#2E7D32]/15 rounded-xl p-6">
            <h3 className="text-base font-semibold text-[#0B3C5D] mb-3 flex items-center gap-2">
              <Compass className="w-4 h-4 text-[#2E7D32]" />
              Recommended Activities in {city.name}
            </h3>
            <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-sm text-[#37474F]">
              {city.thingsToDo.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="text-[#2E7D32] font-bold">·</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Famous Food & Drinks */}
        <section className="space-y-5">
          <div>
            <h2 className="text-2xl font-semibold text-[#0B3C5D] flex items-center gap-2">
              <Utensils className="w-5 h-5 text-[#2E7D32]" />
              Famous Food &amp; Drinks
            </h2>
            <p className="text-sm text-slate-500">Authentic regional specialties and estimated local dining prices</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {foodItems.map((food) => {
              const isUploading = uploadingKey === `food-${food.id}`;
              return (
                <div key={food.id} className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
                  <div className="relative h-44 w-full bg-slate-100">
                    <SafeImage
                      src={food.image}
                      alt={food.name}
                      fallbackLabel={food.name}
                      className="w-full h-full object-cover"
                    />
                    {isAdmin && (
                      <button
                        type="button"
                        disabled={Boolean(uploadingKey)}
                        onClick={() => triggerCardUpload('food', food.id, food.name)}
                        className="absolute top-2.5 right-2.5 inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-[#0B3C5D]/85 hover:bg-[#0B3C5D] text-white text-xs font-medium rounded-lg shadow-sm backdrop-blur-sm transition-colors disabled:opacity-60"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        {isUploading ? 'Uploading...' : 'Upload Pic'}
                      </button>
                    )}
                  </div>
                  <div className="p-5 space-y-2 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-base font-semibold text-[#0B3C5D]">{food.name}</h3>
                      <span className="text-xs font-mono-tabular font-semibold text-[#2E7D32] shrink-0">
                        {formatCompactCurrency(food.approxPricePkr, travelerType)}
                      </span>
                    </div>
                    <p className="text-sm text-[#37474F] leading-relaxed">{food.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Interactive Budget Calculator + Day-wise Itinerary */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5 h-fit">
            <div>
              <h2 className="text-xl font-semibold text-[#0B3C5D]">Interactive Budget Calculator</h2>
              <p className="text-xs text-slate-500 mt-1">Adjust tier, stay duration, and group size to estimate costs</p>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(['Economy', 'Standard', 'Luxury'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setCalcLevel(lvl)}
                  className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    calcLevel === lvl ? 'bg-[#2E7D32] text-white' : 'text-[#37474F] hover:text-[#0B3C5D]'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <label className="block text-xs font-medium text-[#37474F]">
                Days
                <input
                  type="number"
                  min={1}
                  max={21}
                  value={calcDays}
                  onChange={(e) => setCalcDays(Math.max(1, Math.min(21, Number(e.target.value) || 1)))}
                  className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
                />
              </label>
              <label className="block text-xs font-medium text-[#37474F]">
                Persons
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={calcPersons}
                  onChange={(e) => setCalcPersons(Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
                  className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
                />
              </label>
            </div>

            {activePlan && (
              <div className="space-y-2.5 text-sm border-t border-slate-200 pt-4">
                <div className="flex justify-between">
                  <span className="text-slate-600">Hotel (per person / day)</span>
                  <span className="font-mono-tabular font-medium text-[#0B3C5D]">{formatCompactCurrency(activePlan.hotelCost, travelerType)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Local Transport</span>
                  <span className="font-mono-tabular font-medium text-[#0B3C5D]">{formatCompactCurrency(activePlan.transportCost, travelerType)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Food &amp; Dining</span>
                  <span className="font-mono-tabular font-medium text-[#0B3C5D]">{formatCompactCurrency(activePlan.foodCost, travelerType)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Sightseeing Tickets</span>
                  <span className="font-mono-tabular font-medium text-[#0B3C5D]">{formatCompactCurrency(activePlan.ticketCost, travelerType)}</span>
                </div>
                <div className="flex justify-between items-baseline border-t border-slate-200 pt-3 mt-2">
                  <span className="font-semibold text-[#0B3C5D]">Estimated Trip Total</span>
                  <span className="text-lg font-bold font-mono-tabular text-[#2E7D32]">{formatCurrency(estimatedTripTotal, travelerType)}</span>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => onBookCity(city.id, { budgetLevel: calcLevel, days: calcDays, persons: calcPersons })}
              className="w-full py-2.5 px-4 bg-[#F9A825] hover:bg-[#e59714] text-[#0B3C5D] font-semibold text-sm rounded-lg transition-colors"
            >
              Book {city.name} with This Estimate
            </button>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <div>
              <h2 className="text-2xl font-semibold text-[#0B3C5D]">Day-Wise Itinerary</h2>
              <p className="text-sm text-slate-500">Structured daily plan designed for optimal pacing</p>
            </div>
            <div className="space-y-3">
              {itinerary.map((day) => (
                <div key={day.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-1.5">
                  <div className="text-xs font-mono-tabular font-semibold text-[#0277BD]">Day {day.dayNo}</div>
                  <h3 className="text-base font-semibold text-[#0B3C5D]">{day.title}</h3>
                  <p className="text-sm text-[#37474F] leading-relaxed">{day.plan}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Hotels & Transport Options */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-4">
            <h2 className="text-2xl font-semibold text-[#0B3C5D] flex items-center gap-2">
              <Hotel className="w-5 h-5 text-[#2E7D32]" />
              Recommended Stays
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {hotels.map((hotel) => {
                const isUploading = uploadingKey === `hotel-${hotel.id}`;
                return (
                  <div key={hotel.id} className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                    <div className="relative h-36 bg-slate-100">
                      <SafeImage src={hotel.image} alt={hotel.name} fallbackLabel={hotel.name} className="w-full h-full object-cover" />
                      {isAdmin && (
                        <button
                          type="button"
                          disabled={Boolean(uploadingKey)}
                          onClick={() => triggerCardUpload('hotel', hotel.id, hotel.name)}
                          className="absolute top-2.5 right-2.5 inline-flex items-center gap-1.5 px-2.5 py-1.5 bg-[#0B3C5D]/85 hover:bg-[#0B3C5D] text-white text-xs font-medium rounded-lg shadow-sm backdrop-blur-sm transition-colors disabled:opacity-60"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          {isUploading ? 'Uploading...' : 'Upload Pic'}
                        </button>
                      )}
                    </div>
                    <div className="p-4 space-y-1">
                      <div className="text-xs text-[#0277BD] font-medium">{hotel.tier} · {hotel.rating.toFixed(1)} ★</div>
                      <h3 className="text-sm font-semibold text-[#0B3C5D]">{hotel.name}</h3>
                      <div className="text-sm font-mono-tabular font-semibold text-[#2E7D32]">
                        {formatCompactCurrency(hotel.pricePerNight, travelerType)} <span className="text-xs font-normal text-slate-500">/ night</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <h2 className="text-2xl font-semibold text-[#0B3C5D] flex items-center gap-2">
              <Train className="w-5 h-5 text-[#0277BD]" />
              Transport Options
            </h2>
            <div className="space-y-3">
              {transportOptions.map((opt) => (
                <div key={opt.id} className="bg-[#E1F2FB]/55 border border-[#0277BD]/15 rounded-xl p-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-xs font-semibold text-[#0277BD]">{opt.type}</div>
                    <div className="text-sm font-medium text-[#0B3C5D]">{opt.route}</div>
                  </div>
                  <div className="text-sm font-mono-tabular font-semibold text-[#0B3C5D] shrink-0">
                    {formatCompactCurrency(opt.approxFare, travelerType)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Flights Section */}
        <section className="bg-[#E1F2FB]/60 border border-[#0277BD]/20 rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-xs font-semibold text-[#0277BD] flex items-center gap-1.5">
                <Plane className="w-4 h-4" />
                Nearest Airport: {nearestAirport?.name ?? 'Islamabad International'} ({nearestAirport?.iataCode ?? 'ISB'})
              </div>
              <h2 className="text-2xl font-semibold text-[#0B3C5D] mt-1">Flights &amp; Air Access</h2>
              <p className="text-sm text-[#37474F]">Sample flight schedules &amp; fares linking to {city.name}. All fares are clearly marked as sample data.</p>
            </div>
            <button
              type="button"
              onClick={() => onSearchFlightsForAirport(nearestAirport?.iataCode ?? 'ISB')}
              className="px-4 py-2.5 bg-[#0277BD] hover:bg-[#0B3C5D] text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Search Flights
            </button>
          </div>

          {nearestAirport?.isWeatherDependent && (
            <div className="flex items-start gap-3 bg-white border border-[#F9A825]/60 rounded-xl p-4 text-sm text-[#37474F]">
              <AlertTriangle className="w-5 h-5 text-[#F9A825] shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-[#0B3C5D]">Mountain Flight Weather Advisory:</span> Flights into {nearestAirport.name} ({nearestAirport.iataCode}) depend on clear visual mountain weather and may be delayed or rescheduled. Karakoram Highway overland transfer from Islamabad is the primary alternative.
              </div>
            </div>
          )}

          {flights.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {flights.slice(0, 4).map((fl: FlightItem) => (
                <div key={fl.id} className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-3">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="font-semibold text-[#0B3C5D]">{fl.airline} · <span className="font-mono-tabular">{fl.flightNo}</span></span>
                    <span>{fl.flightClass} · Sample Fare</span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-lg font-bold font-mono-tabular text-[#0B3C5D]">{fl.departureTime}</div>
                      <div className="text-xs text-slate-500">{fl.fromAirport?.iataCode}</div>
                    </div>
                    <div className="text-center text-xs text-slate-500">
                      <div>{fl.duration}</div>
                      <div className="border-t border-slate-300 w-20 my-1" />
                      <div>{fl.stops}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-bold font-mono-tabular text-[#0B3C5D]">{fl.arrivalTime}</div>
                      <div className="text-xs text-slate-500">{fl.toAirport?.iataCode}</div>
                    </div>
                  </div>
                  <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                    <span className="text-sm font-mono-tabular font-semibold text-[#2E7D32]">{formatCompactCurrency(fl.fare, travelerType)} / person</span>
                    <button
                      type="button"
                      onClick={() => onBookCity(city.id, { flightId: fl.id, budgetLevel: calcLevel, days: calcDays, persons: calcPersons })}
                      className="px-3 py-1.5 bg-[#2E7D32] hover:bg-[#1B5E20] text-white text-xs font-medium rounded-lg transition-colors whitespace-nowrap"
                    >
                      Add Flight &amp; Book
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[#37474F]">
              Reaching {city.name} connects through {nearestAirport?.name ?? 'Islamabad International'}. Click Search Flights to view domestic and international arrivals.
            </p>
          )}
        </section>

        {/* Local Guides for City */}
        <section id="city-guides" className="space-y-5">
          <div>
            <h2 className="text-2xl font-semibold text-[#0B3C5D] flex items-center gap-2">
              <Users className="w-5 h-5 text-[#2E7D32]" />
              Verified Guides Covering {city.name}
            </h2>
            <p className="text-sm text-slate-500">Hire an approved local specialist and unlock 1-to-1 private trip chat</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {guides.map((g) => (
              <div key={g.id} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-semibold text-[#0B3C5D]">{g.name}</h3>
                    <span className="text-xs font-semibold text-[#F9A825] flex items-center gap-1 tabular-nums">
                      <Star className="w-3.5 h-3.5 fill-current" />
                      {g.rating.toFixed(1)}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500">
                    {g.experienceYears} yrs exp · {g.languages}
                  </div>
                  <p className="text-sm text-[#37474F] leading-relaxed">{g.bio}</p>
                </div>
                <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="text-sm font-mono-tabular font-semibold text-[#2E7D32]">
                    {formatCompactCurrency(g.feePerDay, travelerType)} / day
                  </span>
                  <button
                    type="button"
                    onClick={() => onBookCity(city.id, { guideId: g.id, budgetLevel: calcLevel, days: calcDays, persons: calcPersons })}
                    className="px-3.5 py-2 bg-[#2E7D32] hover:bg-[#1B5E20] text-white text-xs font-medium rounded-lg transition-colors whitespace-nowrap"
                  >
                    Hire Guide
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Reviews & Leave Review */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-4">
            <h2 className="text-2xl font-semibold text-[#0B3C5D]">Traveler Reviews</h2>
            {reviews.length === 0 ? (
              <p className="text-sm text-slate-500">No reviews yet for {city.name}. Be the first to share your experience.</p>
            ) : (
              <div className="space-y-3">
                {reviews.map((rev) => (
                  <div key={rev.id} className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#0B3C5D]">
                        {rev.reviewerName} <span className="font-normal text-slate-500">· {rev.reviewerCountry}</span>
                      </span>
                      <span className="text-[#F9A825] font-semibold flex items-center gap-1 tabular-nums">
                        <Star className="w-3.5 h-3.5 fill-current" />
                        {rev.rating}.0
                      </span>
                    </div>
                    <p className="text-sm text-[#37474F]">{rev.comment}</p>
                    <div className="text-[11px] text-slate-400">{formatDateShort(rev.createdAt)}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 bg-[#E8F5E9]/60 border border-[#2E7D32]/15 rounded-xl p-6 h-fit">
            <h3 className="text-lg font-semibold text-[#0B3C5D] mb-2">Write a Review</h3>
            <form onSubmit={handleReviewSubmit} className="space-y-4">
              <label className="block text-xs font-medium text-[#37474F]">
                Rating
                <select
                  value={reviewRating}
                  onChange={(e) => setReviewRating(Number(e.target.value))}
                  className="mt-1 w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
                >
                  <option value={5}>5 — Exceptional</option>
                  <option value={4}>4 — Very Good</option>
                  <option value={3}>3 — Good</option>
                  <option value={2}>2 — Fair</option>
                  <option value={1}>1 — Needs Improvement</option>
                </select>
              </label>
              <label className="block text-xs font-medium text-[#37474F]">
                Your Experience
                <textarea
                  rows={3}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder={`Share tips about visiting ${city.name}...`}
                  className="mt-1 w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
                  required
                />
              </label>
              {reviewMessage && <p className="text-xs text-[#1B5E20] font-medium">{reviewMessage}</p>}
              <button
                type="submit"
                disabled={submittingReview}
                className="w-full py-2.5 bg-[#2E7D32] hover:bg-[#1B5E20] text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-60"
              >
                {submittingReview ? 'Submitting...' : isSignedIn ? 'Publish Review' : 'Sign In to Review'}
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
