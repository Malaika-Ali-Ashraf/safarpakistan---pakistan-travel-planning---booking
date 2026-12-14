import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, ImagePlus, Plane, ShieldCheck, Star, Trash2, Upload, Users, X } from 'lucide-react';
import type { Airport, CityImage, CitySummary, TravelerType } from '../types.ts';
import { authFetch } from '../lib/firebase.ts';
import { formatCompactCurrency, formatCurrency } from '../utils/format.ts';
import { SafeImage } from './SafeImage.tsx';

interface CityTargetDetails {
  places: Array<{ id: number; name: string; image: string }>;
  foodItems: Array<{ id: number; name: string; image: string }>;
  hotels: Array<{ id: number; name: string; image: string }>;
}

interface PendingUploadFile {
  id: string;
  name: string;
  dataUrl: string;
  sizeKb: number;
}

async function compressImageFile(file: File): Promise<PendingUploadFile> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`Could not read ${file.name}`));
      el.src = objectUrl;
    });

    const maxWidth = 1600;
    const scale = img.naturalWidth > maxWidth ? maxWidth / img.naturalWidth : 1;
    const targetW = Math.max(1, Math.round(img.naturalWidth * scale));
    const targetH = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas not supported');
    ctx.drawImage(img, 0, 0, targetW, targetH);

    let dataUrl = canvas.toDataURL('image/webp', 0.82);
    if (!dataUrl.startsWith('data:image/webp')) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.82);
    }
    const base64Len = dataUrl.split(',')[1]?.length ?? 0;
    const sizeKb = Math.max(1, Math.round((base64Len * 3) / 4 / 1024));

    return {
      id: `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: file.name.replace(/\.[^.]+$/, ''),
      dataUrl,
      sizeKb,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

interface AdminOverviewData {
  stats: {
    totalUsers: number;
    totalBookings: number;
    totalRevenue: number;
    pakistaniTravelers: number;
    foreignTravelers: number;
    topForeignCountries: Array<{ country: string; count: number }>;
    topDestinations: Array<{ city: string; count: number }>;
  };
  guides: Array<{
    id: number;
    name: string;
    email: string;
    experienceYears: number;
    languages: string;
    citiesCovered: string;
    feePerDay: number;
    approved: boolean;
  }>;
  bookings: Array<{
    id: number;
    cityName: string;
    travelerName: string;
    travelerCountry: string;
    startDate: string;
    days: number;
    persons: number;
    totalCost: number;
    status: string;
    payment: { method: string; status: string; referenceCode: string } | null;
  }>;
  cities: CitySummary[];
  cityImages: CityImage[];
  airports: Airport[];
  flights: Array<{
    id: number;
    airline: string;
    flightNo: string;
    fromIata: string;
    toIata: string;
    departureTime: string;
    arrivalTime: string;
    flightClass: string;
    fare: number;
  }>;
  reviews: Array<{
    id: number;
    rating: number;
    comment: string;
    userName: string;
    cityName: string | null;
  }>;
}

interface AdminDashboardViewProps {
  travelerType: TravelerType;
  onRefreshCatalog: () => void;
}

export function AdminDashboardView({ travelerType, onRefreshCatalog }: AdminDashboardViewProps) {
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<'overview' | 'cities' | 'flights' | 'guides' | 'bookings'>('overview');

  // New city form
  const [newCityName, setNewCityName] = useState('');
  const [newCityRegion, setNewCityRegion] = useState<'North' | 'Central' | 'South' | 'West'>('North');
  const [newCitySeason, setNewCitySeason] = useState('April – October');
  const [newCityDays, setNewCityDays] = useState(3);
  const [newCityDesc, setNewCityDesc] = useState('');

  // City image upload form
  const [selectedCityIdForImages, setSelectedCityIdForImages] = useState<number>(1);
  const [cityTargetDetails, setCityTargetDetails] = useState<CityTargetDetails>({ places: [], foodItems: [], hotels: [] });
  const [pendingFiles, setPendingFiles] = useState<PendingUploadFile[]>([]);
  const [uploadTarget, setUploadTarget] = useState<string>('gallery');
  const [setAsCoverOnUpload, setSetAsCoverOnUpload] = useState(false);
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [showUrlMode, setShowUrlMode] = useState(false);
  const [newImgPath, setNewImgPath] = useState('');
  const [newImgCaption, setNewImgCaption] = useState('');
  const [newImgCredit, setNewImgCredit] = useState('Photo by Admin');
  const uploaderSectionRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // New flight form
  const [fromApId, setFromApId] = useState<number>(1);
  const [toApId, setToApId] = useState<number>(2);
  const [airline, setAirline] = useState('PIA');
  const [flightNo, setFlightNo] = useState('PK-312');
  const [depTime, setDepTime] = useState('10:00');
  const [arrTime, setArrTime] = useState('11:30');
  const [fare, setFare] = useState(21500);
  const [flightClass, setFlightClass] = useState<'Economy' | 'Business'>('Economy');

  const [notice, setNotice] = useState<string | null>(null);

  const loadOverview = () => {
    setLoading(true);
    authFetch('/api/admin/overview')
      .then(async (res) => {
        if (!res.ok) throw new Error('Admin access required');
        return (await res.json()) as AdminOverviewData;
      })
      .then((payload) => {
        setData(payload);
        if (payload.cities.length > 0 && !payload.cities.some((c) => c.id === selectedCityIdForImages)) {
          setSelectedCityIdForImages(payload.cities[0].id);
        }
        if (payload.airports.length >= 2) {
          setFromApId(payload.airports[0].id);
          setToApId(payload.airports[1].id);
        }
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load admin overview'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOverview();
  }, []);

  useEffect(() => {
    if (!selectedCityIdForImages) return;
    authFetch(`/api/admin/cities/${selectedCityIdForImages}/details`)
      .then((res) => (res.ok ? res.json() : null))
      .then((details: CityTargetDetails | null) => {
        if (details) {
          setCityTargetDetails({
            places: details.places ?? [],
            foodItems: details.foodItems ?? [],
            hotels: details.hotels ?? [],
          });
          setUploadTarget('gallery');
        }
      })
      .catch(() => {
        // ignore secondary target lookup errors
      });
  }, [selectedCityIdForImages]);

  async function handleGuideDecision(id: number, approved: boolean) {
    const res = await authFetch(`/api/admin/guides/${id}/decision`, {
      method: 'POST',
      body: JSON.stringify({ approved }),
    });
    if (res.ok) {
      setNotice(approved ? 'Guide approved and published.' : 'Guide rejected / hidden.');
      loadOverview();
      onRefreshCatalog();
    }
  }

  async function handleAddCity(e: React.FormEvent) {
    e.preventDefault();
    if (!newCityName.trim()) return;
    const res = await authFetch('/api/admin/cities', {
      method: 'POST',
      body: JSON.stringify({
        name: newCityName.trim(),
        region: newCityRegion,
        bestSeason: newCitySeason,
        recommendedDays: newCityDays,
        description: newCityDesc.trim() || `Scenic highlights and travel packages in ${newCityName}.`,
      }),
    });
    if (res.ok) {
      setNewCityName('');
      setNewCityDesc('');
      setNotice('New destination city created.');
      loadOverview();
      onRefreshCatalog();
    }
  }

  async function handleDeleteCity(cityId: number) {
    const res = await authFetch(`/api/admin/cities/${cityId}`, { method: 'DELETE' });
    if (res.ok) {
      setNotice('Destination removed.');
      loadOverview();
      onRefreshCatalog();
    } else {
      const d = await res.json();
      setNotice(d.error || 'Could not remove city.');
    }
  }

  async function handleFilesPicked(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    const imageFiles = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (imageFiles.length === 0) {
      setNotice('Please select JPEG, PNG, or WebP image files.');
      return;
    }
    try {
      const compressed = await Promise.all(imageFiles.slice(0, 8).map(compressImageFile));
      setPendingFiles((prev) => [...prev, ...compressed].slice(0, 8));
      if (!newImgCaption && compressed[0]) {
        setNewImgCaption(compressed[0].name.replace(/[-_]+/g, ' '));
      }
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Could not process image file.');
    }
  }

  async function handleUploadSelectedFiles(e: React.FormEvent) {
    e.preventDefault();
    if (pendingFiles.length === 0) return;

    setUploadingFiles(true);
    try {
      const [rawTargetType, rawTargetId] = uploadTarget.split(':');
      const targetType =
        rawTargetType === 'place' || rawTargetType === 'food' || rawTargetType === 'hotel' ? rawTargetType : 'gallery';
      const targetId = rawTargetId ? Number(rawTargetId) : null;

      let uploadedCount = 0;
      for (let i = 0; i < pendingFiles.length; i++) {
        const pf = pendingFiles[i];
        const res = await authFetch('/api/admin/upload-image', {
          method: 'POST',
          body: JSON.stringify({
            cityId: selectedCityIdForImages,
            dataUrl: pf.dataUrl,
            caption: pendingFiles.length === 1 && newImgCaption.trim() ? newImgCaption.trim() : pf.name.replace(/[-_]+/g, ' '),
            credit: newImgCredit.trim() || 'Uploaded by Admin',
            targetType: i === 0 ? targetType : 'gallery',
            targetId: i === 0 ? targetId : null,
            setAsCover: setAsCoverOnUpload && i === 0,
          }),
        });
        if (!res.ok) {
          const errPayload = await res.json().catch(() => ({}));
          throw new Error(errPayload.error || `Failed to upload ${pf.name}`);
        }
        uploadedCount += 1;
      }

      setPendingFiles([]);
      setNewImgCaption('');
      setSetAsCoverOnUpload(false);
      setNotice(`Uploaded ${uploadedCount} photo${uploadedCount === 1 ? '' : 's'} for the selected city.`);
      loadOverview();
      onRefreshCatalog();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploadingFiles(false);
    }
  }

  async function handleAddCityImage(e: React.FormEvent) {
    e.preventDefault();
    if (!newImgPath.trim()) return;
    const res = await authFetch(`/api/admin/cities/${selectedCityIdForImages}/images`, {
      method: 'POST',
      body: JSON.stringify({
        imagePath: newImgPath.trim(),
        caption: newImgCaption.trim() || 'City view',
        credit: newImgCredit.trim() || 'Admin Upload',
        isCover: setAsCoverOnUpload,
      }),
    });
    if (res.ok) {
      setNewImgPath('');
      setNewImgCaption('');
      setSetAsCoverOnUpload(false);
      setNotice('City gallery image added.');
      loadOverview();
      onRefreshCatalog();
    }
  }

  async function handleSetCover(imageId: number) {
    const res = await authFetch(`/api/admin/city-images/${imageId}/cover`, { method: 'PUT' });
    if (res.ok) {
      setNotice('Cover image updated.');
      loadOverview();
      onRefreshCatalog();
    }
  }

  async function handleReorderImage(imageId: number, direction: 'up' | 'down') {
    const res = await authFetch(`/api/admin/city-images/${imageId}/reorder`, {
      method: 'PUT',
      body: JSON.stringify({ direction }),
    });
    if (res.ok) {
      loadOverview();
    }
  }

  async function handleDeleteImage(imageId: number) {
    const res = await authFetch(`/api/admin/city-images/${imageId}`, { method: 'DELETE' });
    if (res.ok) {
      setNotice('Image deleted from gallery.');
      loadOverview();
      onRefreshCatalog();
    }
  }

  async function handleAddFlight(e: React.FormEvent) {
    e.preventDefault();
    const res = await authFetch('/api/admin/flights', {
      method: 'POST',
      body: JSON.stringify({
        fromAirportId: fromApId,
        toAirportId: toApId,
        airline,
        flightNo,
        departureTime: depTime,
        arrivalTime: arrTime,
        duration: '1h 30m',
        stops: 'Direct',
        flightClass,
        fare,
      }),
    });
    if (res.ok) {
      setNotice('Sample flight added.');
      loadOverview();
    }
  }

  async function handleDeleteFlight(flightId: number) {
    const res = await authFetch(`/api/admin/flights/${flightId}`, { method: 'DELETE' });
    if (res.ok) {
      setNotice('Flight removed.');
      loadOverview();
    }
  }

  async function handleBookingStatus(id: number, status: string) {
    const res = await authFetch(`/api/admin/bookings/${id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setNotice(`Booking #${id} marked ${status}.`);
      loadOverview();
    }
  }

  async function handleDeleteReview(id: number) {
    const res = await authFetch(`/api/admin/reviews/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setNotice('Review removed.');
      loadOverview();
      onRefreshCatalog();
    }
  }

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-4">
        <div className="h-10 w-64 bg-slate-100 rounded animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-28 bg-slate-100 rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-3">
        <ShieldCheck className="w-10 h-10 text-[#0277BD] mx-auto" />
        <h1 className="text-2xl font-bold text-[#0B3C5D]">Admin Access Required</h1>
        <p className="text-sm text-slate-500">{error ?? 'Sign in with an administrator account to access this console.'}</p>
      </div>
    );
  }

  const cityImagesForSelected = data.cityImages.filter((img) => img.cityId === selectedCityIdForImages);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-[#0277BD]">Administration Console</div>
          <h1 className="text-3xl font-bold text-[#0B3C5D]">SafarPakistan Operations</h1>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {([
            ['overview', 'Overview'],
            ['cities', 'Cities & Images'],
            ['flights', 'Flights'],
            ['guides', 'Guides'],
            ['bookings', 'Bookings & Reviews'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                tab === key ? 'bg-[#2E7D32] text-white' : 'text-[#37474F] hover:text-[#0B3C5D]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {notice && (
        <div className="bg-[#E8F5E9] border border-[#2E7D32]/25 text-[#1B5E20] px-4 py-2.5 rounded-lg text-sm font-medium flex items-center justify-between">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="text-xs underline">
            Dismiss
          </button>
        </div>
      )}

      {tab === 'overview' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs text-slate-500">Registered Users</div>
              <div className="text-2xl font-bold font-mono-tabular text-[#0B3C5D] mt-1">{data.stats.totalUsers}</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs text-slate-500">Total Bookings</div>
              <div className="text-2xl font-bold font-mono-tabular text-[#0B3C5D] mt-1">{data.stats.totalBookings}</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="text-xs text-slate-500">Paid Revenue</div>
              <div className="text-2xl font-bold font-mono-tabular text-[#2E7D32] mt-1">
                {formatCurrency(data.stats.totalRevenue, travelerType)}
              </div>
            </div>
            <div className="bg-[#E1F2FB]/60 border border-[#0277BD]/20 rounded-xl p-5">
              <div className="text-xs text-[#0277BD] font-medium">Pakistani vs Foreign Travelers</div>
              <div className="text-xl font-bold font-mono-tabular text-[#0B3C5D] mt-1">
                {data.stats.pakistaniTravelers} PK · {data.stats.foreignTravelers} Int’l
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <h2 className="text-base font-semibold text-[#0B3C5D]">Top Foreign Traveler Countries</h2>
              <div className="space-y-2 text-sm">
                {data.stats.topForeignCountries.length === 0 ? (
                  <p className="text-xs text-slate-500">No foreign traveler accounts yet.</p>
                ) : (
                  data.stats.topForeignCountries.map((row) => (
                    <div key={row.country} className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <span className="text-[#37474F]">{row.country}</span>
                      <span className="font-mono-tabular font-semibold text-[#0277BD]">{row.count} traveler(s)</span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <h2 className="text-base font-semibold text-[#0B3C5D]">Top Booked Destinations</h2>
              <div className="space-y-2 text-sm">
                {data.stats.topDestinations.map((row) => (
                  <div key={row.city} className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <span className="text-[#37474F]">{row.city}</span>
                    <span className="font-mono-tabular font-semibold text-[#2E7D32]">{row.count} booking(s)</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'cities' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Add City */}
            <form onSubmit={handleAddCity} className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4 h-fit">
              <h2 className="text-lg font-semibold text-[#0B3C5D]">Add New Destination</h2>
              <input
                type="text"
                value={newCityName}
                onChange={(e) => setNewCityName(e.target.value)}
                placeholder="City Name (e.g., Chitral)"
                required
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={newCityRegion}
                  onChange={(e) => setNewCityRegion(e.target.value as 'North' | 'Central' | 'South' | 'West')}
                  className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
                >
                  <option value="North">North</option>
                  <option value="Central">Central</option>
                  <option value="South">South</option>
                  <option value="West">West</option>
                </select>
                <input
                  type="number"
                  min={1}
                  max={14}
                  value={newCityDays}
                  onChange={(e) => setNewCityDays(Number(e.target.value) || 3)}
                  className="px-3 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
                />
              </div>
              <input
                type="text"
                value={newCitySeason}
                onChange={(e) => setNewCitySeason(e.target.value)}
                placeholder="Best Season"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <textarea
                rows={2}
                value={newCityDesc}
                onChange={(e) => setNewCityDesc(e.target.value)}
                placeholder="Short city description..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
              <button type="submit" className="w-full py-2.5 bg-[#2E7D32] hover:bg-[#1B5E20] text-white text-sm font-medium rounded-lg">
                Create City
              </button>
            </form>

            {/* City Gallery Image Manager */}
            <div ref={uploaderSectionRef} className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-[#0B3C5D] flex items-center gap-2">
                    <ImagePlus className="w-5 h-5 text-[#0277BD]" />
                    City Photo Uploader &amp; Gallery
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Upload photos from your computer (auto-optimized WebP/JPEG &lt; 300 KB) for any city cover, gallery, place, food, or hotel.
                  </p>
                </div>
                <select
                  value={selectedCityIdForImages}
                  onChange={(e) => setSelectedCityIdForImages(Number(e.target.value))}
                  className="px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white font-medium text-[#0B3C5D]"
                >
                  {data.cities.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.region})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setShowUrlMode(false)}
                    className={`px-3 py-1 rounded-md font-medium ${!showUrlMode ? 'bg-[#0277BD] text-white' : 'text-slate-600 hover:bg-slate-100'}`}
                  >
                    Upload Photo Files
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowUrlMode(true)}
                    className={`px-3 py-1 rounded-md font-medium ${showUrlMode ? 'bg-[#0277BD] text-white' : 'text-slate-600 hover:bg-slate-100'}`}
                  >
                    Paste Image URL
                  </button>
                </div>
                <span className="text-xs text-slate-500 tabular-nums">{cityImagesForSelected.length} photo(s) saved</span>
              </div>

              {!showUrlMode ? (
                <form onSubmit={handleUploadSelectedFiles} className="space-y-3">
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDragging(false);
                      handleFilesPicked(e.dataTransfer.files);
                    }}
                    onClick={() => fileInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-colors ${
                      isDragging ? 'border-[#0277BD] bg-[#E1F2FB]/60' : 'border-slate-300 hover:border-[#2E7D32] bg-slate-50/70'
                    }`}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={(e) => {
                        handleFilesPicked(e.target.files);
                        e.target.value = '';
                      }}
                      className="hidden"
                    />
                    <Upload className="w-6 h-6 text-[#0277BD] mx-auto mb-1.5" />
                    <div className="text-xs font-semibold text-[#0B3C5D]">
                      Click to choose photos or drag &amp; drop here
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Supports JPG, PNG, WebP (up to 8 images per batch)
                    </div>
                  </div>

                  {pendingFiles.length > 0 && (
                    <div className="space-y-3 bg-[#E8F5E9]/45 border border-[#2E7D32]/20 rounded-xl p-3">
                      <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                        {pendingFiles.map((pf) => (
                          <div key={pf.id} className="relative rounded-lg overflow-hidden border border-slate-200 bg-white">
                            <img src={pf.dataUrl} alt={pf.name} className="w-full h-16 object-cover" />
                            <div className="px-1.5 py-1 text-[10px] text-slate-600 flex items-center justify-between">
                              <span className="truncate">{pf.name}</span>
                              <span className="font-mono-tabular shrink-0 ml-1">{pf.sizeKb}KB</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => setPendingFiles((prev) => prev.filter((item) => item.id !== pf.id))}
                              className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/65 text-white flex items-center justify-center text-[10px]"
                              title="Remove file"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <select
                          value={uploadTarget}
                          onChange={(e) => setUploadTarget(e.target.value)}
                          className="px-2.5 py-2 border border-slate-300 rounded-lg text-xs bg-white"
                        >
                          <option value="gallery">Target: City Gallery</option>
                          {cityTargetDetails.places.map((p) => (
                            <option key={`place-${p.id}`} value={`place:${p.id}`}>
                              Place: {p.name}
                            </option>
                          ))}
                          {cityTargetDetails.foodItems.map((f) => (
                            <option key={`food-${f.id}`} value={`food:${f.id}`}>
                              Food: {f.name}
                            </option>
                          ))}
                          {cityTargetDetails.hotels.map((h) => (
                            <option key={`hotel-${h.id}`} value={`hotel:${h.id}`}>
                              Hotel: {h.name}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={newImgCaption}
                          onChange={(e) => setNewImgCaption(e.target.value)}
                          placeholder="Photo caption (optional)"
                          className="px-2.5 py-2 border border-slate-300 rounded-lg text-xs bg-white"
                        />
                        <input
                          type="text"
                          value={newImgCredit}
                          onChange={(e) => setNewImgCredit(e.target.value)}
                          placeholder="Photo credit"
                          className="px-2.5 py-2 border border-slate-300 rounded-lg text-xs bg-white"
                        />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="inline-flex items-center gap-2 text-xs text-[#0B3C5D] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={setAsCoverOnUpload}
                            onChange={(e) => setSetAsCoverOnUpload(e.target.checked)}
                            className="accent-[#2E7D32]"
                          />
                          Set first uploaded photo as city cover image
                        </label>
                        <button
                          type="submit"
                          disabled={uploadingFiles}
                          className="px-4 py-2 bg-[#2E7D32] hover:bg-[#1B5E20] text-white text-xs font-semibold rounded-lg disabled:opacity-60"
                        >
                          {uploadingFiles ? 'Uploading...' : `Upload ${pendingFiles.length} Photo${pendingFiles.length === 1 ? '' : 's'}`}
                        </button>
                      </div>
                    </div>
                  )}
                </form>
              ) : (
                <form onSubmit={handleAddCityImage} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={newImgPath}
                    onChange={(e) => setNewImgPath(e.target.value)}
                    placeholder="Image URL or /src/assets/..."
                    required
                    className="px-3 py-2 border border-slate-300 rounded-lg text-xs"
                  />
                  <input
                    type="text"
                    value={newImgCaption}
                    onChange={(e) => setNewImgCaption(e.target.value)}
                    placeholder="Caption"
                    className="px-3 py-2 border border-slate-300 rounded-lg text-xs"
                  />
                  <button type="submit" className="px-3 py-2 bg-[#0277BD] text-white text-xs font-medium rounded-lg">
                    Add Image URL
                  </button>
                </form>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {cityImagesForSelected.map((img, idx) => (
                  <div key={img.id} className="border border-slate-200 rounded-lg overflow-hidden bg-slate-50 flex flex-col">
                    <div className="h-24 bg-slate-100">
                      <SafeImage src={img.imagePath} alt={img.altText} fallbackLabel={img.caption} className="w-full h-full object-cover" />
                    </div>
                    <div className="p-2 space-y-1.5 text-[11px] flex-1 flex flex-col justify-between">
                      <div className="font-medium text-[#0B3C5D] line-clamp-1">{img.caption}</div>
                      <div className="flex items-center justify-between gap-1">
                        {img.isCover ? (
                          <span className="text-[#2E7D32] font-semibold">Cover</span>
                        ) : (
                          <button type="button" onClick={() => handleSetCover(img.id)} className="text-[#0277BD] hover:underline">
                            Set Cover
                          </button>
                        )}
                        <div className="flex items-center gap-1">
                          {idx > 0 && (
                            <button
                              type="button"
                              onClick={() => handleReorderImage(img.id, 'up')}
                              title="Move earlier"
                              className="p-0.5 text-slate-500 hover:text-[#0B3C5D]"
                            >
                              <ArrowLeft className="w-3 h-3" />
                            </button>
                          )}
                          {idx < cityImagesForSelected.length - 1 && (
                            <button
                              type="button"
                              onClick={() => handleReorderImage(img.id, 'down')}
                              title="Move later"
                              className="p-0.5 text-slate-500 hover:text-[#0B3C5D]"
                            >
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          )}
                          <button type="button" onClick={() => handleDeleteImage(img.id)} className="text-red-600 hover:underline ml-1">
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-3 px-4">Cover &amp; City</th>
                  <th className="py-3 px-4">Region</th>
                  <th className="py-3 px-4">Photos</th>
                  <th className="py-3 px-4">Best Season</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                {data.cities.map((c) => {
                  const photoCount = data.cityImages.filter((img) => img.cityId === c.id).length;
                  return (
                    <tr key={c.id}>
                      <td className="py-2.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-8 rounded overflow-hidden bg-slate-100 shrink-0">
                            <SafeImage src={c.coverImage} alt={c.name} fallbackLabel={c.name} className="w-full h-full object-cover" />
                          </div>
                          <span className="font-semibold text-[#0B3C5D]">{c.name}</span>
                        </div>
                      </td>
                      <td className="py-2.5 px-4">{c.region}</td>
                      <td className="py-2.5 px-4 tabular-nums text-slate-600">{photoCount} pics</td>
                      <td className="py-2.5 px-4 text-slate-600">{c.bestSeason}</td>
                      <td className="py-2.5 px-4 text-right space-x-3">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCityIdForImages(c.id);
                            uploaderSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                          }}
                          className="text-xs font-semibold text-[#0277BD] hover:underline inline-flex items-center gap-1"
                        >
                          <Upload className="w-3.5 h-3.5" /> Upload Pics
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCity(c.id)}
                          className="text-xs text-red-700 hover:underline inline-flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'flights' && (
        <div className="space-y-6">
          <form onSubmit={handleAddFlight} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-lg font-semibold text-[#0B3C5D] flex items-center gap-2">
              <Plane className="w-5 h-5 text-[#0277BD]" />
              Add Sample Flight Route
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-7 gap-3">
              <select value={fromApId} onChange={(e) => setFromApId(Number(e.target.value))} className="px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white">
                {data.airports.map((a) => (
                  <option key={a.id} value={a.id}>From: {a.iataCode}</option>
                ))}
              </select>
              <select value={toApId} onChange={(e) => setToApId(Number(e.target.value))} className="px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white">
                {data.airports.map((a) => (
                  <option key={a.id} value={a.id}>To: {a.iataCode}</option>
                ))}
              </select>
              <input type="text" value={airline} onChange={(e) => setAirline(e.target.value)} placeholder="Airline" className="px-3 py-2 border border-slate-300 rounded-lg text-xs" />
              <input type="text" value={flightNo} onChange={(e) => setFlightNo(e.target.value)} placeholder="Flight #" className="px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono-tabular" />
              <input type="text" value={`${depTime}-${arrTime}`} onChange={(e) => { const [d, a] = e.target.value.split('-'); setDepTime(d || '10:00'); setArrTime(a || '11:30'); }} className="px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono-tabular" />
              <input type="number" value={fare} onChange={(e) => setFare(Number(e.target.value) || 20000)} className="px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono-tabular" />
              <select value={flightClass} onChange={(e) => setFlightClass(e.target.value as 'Economy' | 'Business')} className="px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white">
                <option value="Economy">Economy</option>
                <option value="Business">Business</option>
              </select>
            </div>
            <button type="submit" className="px-5 py-2 bg-[#2E7D32] hover:bg-[#1B5E20] text-white text-xs font-semibold rounded-lg">
              Add Flight
            </button>
          </form>

          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-3 px-4">Flight</th>
                  <th className="py-3 px-4">Route</th>
                  <th className="py-3 px-4">Schedule</th>
                  <th className="py-3 px-4">Class</th>
                  <th className="py-3 px-4">Fare</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                {data.flights.map((f) => (
                  <tr key={f.id}>
                    <td className="py-2.5 px-4 font-medium text-[#0B3C5D]">{f.airline} · <span className="font-mono-tabular">{f.flightNo}</span></td>
                    <td className="py-2.5 px-4 font-mono-tabular">{f.fromIata} → {f.toIata}</td>
                    <td className="py-2.5 px-4 font-mono-tabular">{f.departureTime} – {f.arrivalTime}</td>
                    <td className="py-2.5 px-4">{f.flightClass}</td>
                    <td className="py-2.5 px-4 font-mono-tabular">{formatCompactCurrency(f.fare, travelerType)}</td>
                    <td className="py-2.5 px-4 text-right">
                      <button type="button" onClick={() => handleDeleteFlight(f.id)} className="text-red-700 text-xs hover:underline">
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'guides' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2">
            <Users className="w-5 h-5 text-[#2E7D32]" />
            <h2 className="text-lg font-semibold text-[#0B3C5D]">Guide Applications &amp; Roster</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {data.guides.map((g) => (
              <div key={g.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="font-semibold text-[#0B3C5D]">
                    {g.name} <span className="text-xs font-normal text-slate-500">({g.email})</span>
                  </div>
                  <div className="text-xs text-slate-600">
                    {g.experienceYears} yrs · {g.languages} · Cities: {g.citiesCovered} · Fee: {formatCompactCurrency(g.feePerDay, travelerType)}/day
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-semibold ${g.approved ? 'text-[#2E7D32]' : 'text-[#F9A825]'}`}>
                    {g.approved ? 'Approved' : 'Pending Review'}
                  </span>
                  {!g.approved && (
                    <button
                      type="button"
                      onClick={() => handleGuideDecision(g.id, true)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-[#2E7D32] text-white text-xs font-medium rounded-lg"
                    >
                      <Check className="w-3.5 h-3.5" /> Approve
                    </button>
                  )}
                  {g.approved && (
                    <button
                      type="button"
                      onClick={() => handleGuideDecision(g.id, false)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 border border-slate-300 text-slate-600 text-xs font-medium rounded-lg"
                    >
                      <X className="w-3.5 h-3.5" /> Suspend
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'bookings' && (
        <div className="space-y-8">
          <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
            <div className="px-6 py-4 border-b border-slate-200 font-semibold text-[#0B3C5D]">All Bookings &amp; Payments</div>
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-3 px-4">ID</th>
                  <th className="py-3 px-4">Traveler</th>
                  <th className="py-3 px-4">City</th>
                  <th className="py-3 px-4">Total</th>
                  <th className="py-3 px-4">Payment</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                {data.bookings.map((b) => (
                  <tr key={b.id}>
                    <td className="py-2.5 px-4 font-mono-tabular">#{b.id}</td>
                    <td className="py-2.5 px-4">{b.travelerName} ({b.travelerCountry})</td>
                    <td className="py-2.5 px-4 font-medium text-[#0B3C5D]">{b.cityName}</td>
                    <td className="py-2.5 px-4 font-mono-tabular">{formatCompactCurrency(b.totalCost, travelerType)}</td>
                    <td className="py-2.5 px-4">{b.payment?.method ?? '—'} · {b.payment?.status ?? 'Pending'}</td>
                    <td className="py-2.5 px-4">
                      <select
                        value={b.status}
                        onChange={(e) => handleBookingStatus(b.id, e.target.value)}
                        className="px-2 py-1 border border-slate-300 rounded text-xs bg-white"
                      >
                        <option value="Upcoming">Upcoming</option>
                        <option value="Completed">Completed</option>
                        <option value="Cancelled">Cancelled</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 font-semibold text-[#0B3C5D]">Review Moderation</div>
            <div className="divide-y divide-slate-100">
              {data.reviews.map((r) => (
                <div key={r.id} className="p-4 flex items-start justify-between gap-4 text-sm">
                  <div>
                    <div className="text-xs font-semibold text-[#0B3C5D] flex items-center gap-2">
                      <span>{r.userName}</span>
                      <span className="text-slate-400">· {r.cityName ?? 'Guide Review'}</span>
                      <span className="text-[#F9A825] inline-flex items-center gap-0.5"><Star className="w-3 h-3 fill-current" /> {r.rating}</span>
                    </div>
                    <p className="text-xs text-[#37474F] mt-1">{r.comment}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteReview(r.id)}
                    className="text-xs text-red-700 hover:underline shrink-0"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
