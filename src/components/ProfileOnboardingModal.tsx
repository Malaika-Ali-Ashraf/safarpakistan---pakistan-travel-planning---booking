import { useMemo, useState } from 'react';
import { Globe, Search, ShieldCheck, X } from 'lucide-react';
import type { Country, LanguageCode, TravelerType, UserAccount } from '../types.ts';
import { authFetch } from '../lib/firebase.ts';

interface ProfileOnboardingModalProps {
  user: UserAccount;
  countries: Country[];
  isMandatoryOnboarding?: boolean;
  onClose: () => void;
  onSaved: (updated: UserAccount) => void;
}

export function ProfileOnboardingModal({
  user,
  countries,
  isMandatoryOnboarding = false,
  onClose,
  onSaved,
}: ProfileOnboardingModalProps) {
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone);
  const [photo, setPhoto] = useState(user.photo);
  const [bio, setBio] = useState(user.bio);
  const [role, setRole] = useState<'traveler' | 'guide'>(user.role === 'guide' ? 'guide' : 'traveler');
  const [travelerType, setTravelerType] = useState<TravelerType>(user.travelerType === 'Foreign' ? 'Foreign' : 'Pakistani');
  const [countrySearch, setCountrySearch] = useState('');
  const [selectedCountry, setSelectedCountry] = useState(
    user.travelerType === 'Foreign' && user.country !== 'Pakistan' ? user.country : 'United Kingdom',
  );
  const [preferredLanguage, setPreferredLanguage] = useState<LanguageCode>(user.preferredLanguage === 'ur' ? 'ur' : 'en');

  // Guide fields
  const [experienceYears, setExperienceYears] = useState(user.guideProfile?.experienceYears ?? 3);
  const [languages, setLanguages] = useState(user.guideProfile?.languages ?? 'English, Urdu');
  const [citiesCovered, setCitiesCovered] = useState(user.guideProfile?.citiesCovered ?? 'Hunza, Skardu, Islamabad');
  const [feePerDay, setFeePerDay] = useState(user.guideProfile?.feePerDay ?? 7000);
  const [available, setAvailable] = useState(user.guideProfile?.available ?? true);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const foreignCountries = useMemo(
    () =>
      countries.filter(
        (c) =>
          c.name !== 'Pakistan' &&
          (!countrySearch.trim() || c.name.toLowerCase().includes(countrySearch.trim().toLowerCase())),
      ),
    [countries, countrySearch],
  );

  const selectedCountryInfo = countries.find((c) => c.name === selectedCountry);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (travelerType === 'Foreign' && !selectedCountry) {
      setError('Please select the country you belong to.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const res = await authFetch('/api/me', {
        method: 'PUT',
        body: JSON.stringify({
          name,
          phone,
          photo,
          bio,
          role: user.role === 'admin' ? 'admin' : role,
          travelerType,
          country: travelerType === 'Pakistani' ? 'Pakistan' : selectedCountry,
          preferredLanguage,
          guideProfile:
            role === 'guide'
              ? { experienceYears, languages, citiesCovered, feePerDay, available, bio }
              : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save profile');
      onSaved(data.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-[#0B3C5D]/65 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[92vh] overflow-y-auto shadow-xl">
        <div className="sticky top-0 bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between z-10">
          <div>
            <div className="text-xs font-semibold text-[#0277BD]">
              {isMandatoryOnboarding ? 'Complete Your Travel Profile' : 'Account & Origin Settings'}
            </div>
            <h2 className="text-xl font-bold text-[#0B3C5D]">Traveler Profile &amp; Preferences</h2>
          </div>
          {!isMandatoryOnboarding && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close profile dialog"
              className="p-2 text-slate-500 hover:text-[#0B3C5D] rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Role selection (Traveler or Guide; Admin keeps admin status) */}
          {user.role !== 'admin' ? (
            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#0B3C5D]">Account Role</div>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRole('traveler')}
                  className={`p-3 rounded-xl border text-left transition-colors ${
                    role === 'traveler' ? 'border-[#2E7D32] bg-[#E8F5E9]' : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="text-sm font-semibold text-[#0B3C5D]">Traveler</div>
                  <div className="text-xs text-slate-500">Explore cities, search flights &amp; book trips</div>
                </button>
                <button
                  type="button"
                  onClick={() => setRole('guide')}
                  className={`p-3 rounded-xl border text-left transition-colors ${
                    role === 'guide' ? 'border-[#2E7D32] bg-[#E8F5E9]' : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="text-sm font-semibold text-[#0B3C5D]">Guide (Trainer)</div>
                  <div className="text-xs text-slate-500">Create guide listing &amp; receive bookings</div>
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-[#E8F5E9] border border-[#2E7D32]/20 rounded-xl px-4 py-3 text-xs font-medium text-[#1B5E20] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4" />
              Signed in as Platform Administrator ({user.email})
            </div>
          )}

          {/* Origin Question (PRD Section 5.1) */}
          <div className="bg-[#E1F2FB]/55 border border-[#0277BD]/20 rounded-xl p-5 space-y-4">
            <div className="text-sm font-semibold text-[#0B3C5D] flex items-center gap-2">
              <Globe className="w-4 h-4 text-[#0277BD]" />
              Are you from Pakistan or a foreign country?
            </div>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setTravelerType('Pakistani')}
                className={`py-2.5 px-4 rounded-lg border text-sm font-medium transition-colors ${
                  travelerType === 'Pakistani'
                    ? 'bg-[#2E7D32] border-[#2E7D32] text-white'
                    : 'bg-white border-slate-300 text-[#37474F]'
                }`}
              >
                Pakistani
              </button>
              <button
                type="button"
                onClick={() => setTravelerType('Foreign')}
                className={`py-2.5 px-4 rounded-lg border text-sm font-medium transition-colors ${
                  travelerType === 'Foreign'
                    ? 'bg-[#0277BD] border-[#0277BD] text-white'
                    : 'bg-white border-slate-300 text-[#37474F]'
                }`}
              >
                Foreign
              </button>
            </div>

            {travelerType === 'Foreign' && (
              <div className="space-y-3 pt-1">
                <label className="block text-xs font-semibold text-[#0B3C5D]">
                  Which country do you belong to? (Required)
                  <div className="relative mt-1.5">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={countrySearch}
                      onChange={(e) => setCountrySearch(e.target.value)}
                      placeholder="Filter countries..."
                      className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
                    />
                  </div>
                </label>
                <select
                  value={selectedCountry}
                  onChange={(e) => setSelectedCountry(e.target.value)}
                  required
                  className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-lg text-sm"
                >
                  {foreignCountries.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name} ({c.currency})
                    </option>
                  ))}
                </select>

                {selectedCountryInfo && (
                  <div className="bg-white border border-[#0277BD]/20 rounded-lg p-3 text-xs text-[#37474F] space-y-1">
                    <div className="font-semibold text-[#0B3C5D]">General Travel &amp; Visa Note ({selectedCountryInfo.name})</div>
                    <p>{selectedCountryInfo.visaGuidance}</p>
                    <p className="text-slate-500">{selectedCountryInfo.embassyContact}</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Standard Profile Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block text-xs font-medium text-[#37474F]">
              Full Name
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </label>
            <label className="block text-xs font-medium text-[#37474F]">
              Phone Number
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+92 300 0000000"
                className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </label>
            <label className="block text-xs font-medium text-[#37474F]">
              Photo URL (Optional)
              <input
                type="url"
                value={photo}
                onChange={(e) => setPhoto(e.target.value)}
                placeholder="https://..."
                className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </label>
            <label className="block text-xs font-medium text-[#37474F]">
              Preferred Interface Language
              <select
                value={preferredLanguage}
                onChange={(e) => setPreferredLanguage(e.target.value as LanguageCode)}
                className="mt-1 w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm"
              >
                <option value="en">English</option>
                <option value="ur">اردو (Urdu Headings &amp; Summaries)</option>
              </select>
            </label>
          </div>

          <label className="block text-xs font-medium text-[#37474F]">
            Short Bio
            <textarea
              rows={2}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Share your travel interests or guiding experience..."
              className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </label>

          {/* Guide-specific application fields */}
          {role === 'guide' && (
            <div className="border-t border-slate-200 pt-4 space-y-4">
              <div className="text-sm font-semibold text-[#0B3C5D]">
                Guide Profile Details {user.guideProfile?.approved ? '(Approved)' : '(Requires Admin Approval)'}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block text-xs font-medium text-[#37474F]">
                  Years of Experience
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={experienceYears}
                    onChange={(e) => setExperienceYears(Number(e.target.value) || 0)}
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
                  />
                </label>
                <label className="block text-xs font-medium text-[#37474F]">
                  Daily Fee (PKR)
                  <input
                    type="number"
                    min={1500}
                    max={50000}
                    value={feePerDay}
                    onChange={(e) => setFeePerDay(Number(e.target.value) || 6500)}
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm tabular-nums"
                  />
                </label>
                <label className="block text-xs font-medium text-[#37474F]">
                  Languages Spoken
                  <input
                    type="text"
                    value={languages}
                    onChange={(e) => setLanguages(e.target.value)}
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </label>
                <label className="block text-xs font-medium text-[#37474F]">
                  Cities Covered
                  <input
                    type="text"
                    value={citiesCovered}
                    onChange={(e) => setCitiesCovered(e.target.value)}
                    className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                  />
                </label>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#37474F]">
                <input
                  type="checkbox"
                  checked={available}
                  onChange={(e) => setAvailable(e.target.checked)}
                  className="rounded border-slate-300"
                />
                Available for new traveler bookings
              </label>
            </div>
          )}

          {error && <p className="text-sm text-red-700 font-medium">{error}</p>}

          <div className="flex justify-end gap-3 pt-2">
            {!isMandatoryOnboarding && (
              <button type="button" onClick={onClose} className="px-4 py-2 text-sm text-slate-600">
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 bg-[#2E7D32] hover:bg-[#1B5E20] text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
