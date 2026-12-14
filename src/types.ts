export type TravelerType = 'Pakistani' | 'Foreign';
export type UserRole = 'traveler' | 'guide' | 'admin';
export type Region = 'North' | 'Central' | 'South' | 'West';
export type BudgetLevel = 'Economy' | 'Standard' | 'Luxury';
export type LanguageCode = 'en' | 'ur';

export interface Country {
  id: number;
  name: string;
  isoCode: string;
  currency: string;
  visaGuidance: string;
  embassyContact: string;
}

export interface Airport {
  id: number;
  name: string;
  city: string;
  iataCode: string;
  country: string;
  isWeatherDependent: boolean;
}

export interface GuideProfile {
  id: number;
  userId: number;
  experienceYears: number;
  languages: string;
  citiesCovered: string;
  feePerDay: number;
  rating: number;
  approved: boolean;
  available: boolean;
  bio: string;
  name?: string;
  photo?: string;
  phone?: string;
  reviews?: Array<{
    id: number;
    rating: number;
    comment: string;
    createdAt: string;
    reviewerName: string;
    reviewerCountry: string;
  }>;
}

export interface UserAccount {
  id: number;
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  phone: string;
  photo: string;
  travelerType: TravelerType;
  country: string;
  bio: string;
  preferredLanguage: LanguageCode;
  onboardingCompleted: boolean;
  guideProfile?: GuideProfile | null;
}

export interface CitySummary {
  id: number;
  slug: string;
  name: string;
  nameUr: string;
  region: Region;
  description: string;
  descriptionUr: string;
  bestSeason: string;
  recommendedDays: number;
  coverImage: string;
  nearestAirportId: number | null;
  nearestAirport: Airport | null;
  lat: number;
  lng: number;
  weatherSummary: string;
  weatherTempC: number;
  safetyTips: string;
  emergencyNumbers: string;
  thingsToDo: string[];
  isNew: boolean;
  economyDailyPkr: number;
  standardDailyPkr: number;
  budgetTier: BudgetLevel;
}

export interface CityImage {
  id: number;
  cityId: number;
  imagePath: string;
  caption: string;
  altText: string;
  isCover: boolean;
  sortOrder: number;
  credit: string;
}

export interface PlaceItem {
  id: number;
  cityId: number;
  name: string;
  description: string;
  image: string;
  category: string;
}

export interface FoodItem {
  id: number;
  cityId: number;
  name: string;
  description: string;
  image: string;
  approxPricePkr: number;
}

export interface ItineraryDay {
  id: number;
  cityId: number;
  dayNo: number;
  title: string;
  plan: string;
}

export interface BudgetPlan {
  id: number;
  cityId: number;
  level: BudgetLevel;
  hotelCost: number;
  transportCost: number;
  foodCost: number;
  ticketCost: number;
}

export interface HotelItem {
  id: number;
  cityId: number;
  name: string;
  pricePerNight: number;
  rating: number;
  image: string;
  tier: string;
}

export interface TransportOption {
  id: number;
  cityId: number;
  type: string;
  route: string;
  approxFare: number;
}

export interface FlightItem {
  id: number;
  fromAirportId: number;
  toAirportId: number;
  airline: string;
  flightNo: string;
  departureTime: string;
  arrivalTime: string;
  duration: string;
  stops: string;
  flightClass: 'Economy' | 'Business';
  fare: number;
  baggageNote: string;
  isInternational: boolean;
  isSample: boolean;
  fromAirport?: Airport;
  toAirport?: Airport;
}

export interface ReviewItem {
  id: number;
  rating: number;
  comment: string;
  createdAt: string;
  cityId?: number | null;
  guideId?: number | null;
  reviewerName: string;
  reviewerCountry: string;
  reviewerType: string;
  cityName?: string | null;
  citySlug?: string | null;
}

export interface CityDetailPayload {
  city: CitySummary;
  nearestAirport: Airport | null;
  images: CityImage[];
  places: PlaceItem[];
  foodItems: FoodItem[];
  itinerary: ItineraryDay[];
  budgetPlans: BudgetPlan[];
  hotels: HotelItem[];
  transportOptions: TransportOption[];
  flights: FlightItem[];
  guides: GuideProfile[];
  reviews: ReviewItem[];
}

export interface PaymentRecord {
  id: number;
  bookingId: number;
  amount: number;
  method: 'JazzCash' | 'Easypaisa' | 'Card';
  status: 'Pending' | 'Paid' | 'Failed' | 'Refunded';
  referenceCode: string;
  paidAt: string | null;
}

export interface BookingRecord {
  id: number;
  userId: number;
  cityId: number;
  guideId: number | null;
  flightId: number | null;
  returnFlightId: number | null;
  hotelName: string;
  transportPref: string;
  budgetLevel: BudgetLevel;
  startDate: string;
  days: number;
  persons: number;
  totalCost: number;
  status: 'Upcoming' | 'Completed' | 'Cancelled' | 'Refund Requested';
  createdAt: string;
  city: CitySummary | null;
  traveler: {
    id: number;
    name: string;
    email: string;
    phone: string;
    country: string;
    travelerType: string;
  } | null;
  guide: (GuideProfile & { user?: { id: number; name: string; email: string; phone: string } }) | null;
  outboundFlight: FlightItem | null;
  returnFlight: FlightItem | null;
  payment: PaymentRecord | null;
  unreadCount: number;
}

export interface ChatMessage {
  id: number;
  senderId: number;
  receiverId: number;
  bookingId: number;
  message: string;
  sentAt: string;
  isRead: boolean;
  senderName: string;
}
