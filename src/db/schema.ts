import { relations } from 'drizzle-orm';
import {
  boolean,
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const countries = pgTable('countries', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  isoCode: text('iso_code').notNull(),
  currency: text('currency').notNull(),
  visaGuidance: text('visa_guidance').notNull(),
  embassyContact: text('embassy_contact').notNull(),
});

export const airports = pgTable('airports', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  city: text('city').notNull(),
  iataCode: text('iata_code').notNull().unique(),
  country: text('country').notNull(),
  isWeatherDependent: boolean('is_weather_dependent').default(false).notNull(),
});

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  name: text('name').notNull(),
  email: text('email').notNull(),
  role: text('role').default('traveler').notNull(), // 'traveler' | 'guide' | 'admin'
  phone: text('phone').default('').notNull(),
  photo: text('photo').default('').notNull(),
  travelerType: text('traveler_type').default('Pakistani').notNull(), // 'Pakistani' | 'Foreign'
  country: text('country').default('Pakistan').notNull(),
  bio: text('bio').default('').notNull(),
  preferredLanguage: text('preferred_language').default('en').notNull(),
  onboardingCompleted: boolean('onboarding_completed').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const cities = pgTable('cities', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  nameUr: text('name_ur').default('').notNull(),
  region: text('region').notNull(), // 'North' | 'Central' | 'South' | 'West'
  description: text('description').notNull(),
  descriptionUr: text('description_ur').default('').notNull(),
  bestSeason: text('best_season').notNull(),
  recommendedDays: integer('recommended_days').notNull(),
  coverImage: text('cover_image').notNull(),
  nearestAirportId: integer('nearest_airport_id').references(() => airports.id),
  lat: doublePrecision('lat').notNull(),
  lng: doublePrecision('lng').notNull(),
  weatherSummary: text('weather_summary').notNull(),
  weatherTempC: integer('weather_temp_c').notNull(),
  safetyTips: text('safety_tips').notNull(),
  emergencyNumbers: text('emergency_numbers').notNull(),
  thingsToDo: jsonb('things_to_do').$type<string[]>().default([]).notNull(),
  isNew: boolean('is_new').default(false).notNull(),
});

export const places = pgTable('places', {
  id: serial('id').primaryKey(),
  cityId: integer('city_id')
    .references(() => cities.id, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull(),
  description: text('description').notNull(),
  image: text('image').notNull(),
  category: text('category').default('Landmark').notNull(),
});

export const foodItems = pgTable('food_items', {
  id: serial('id').primaryKey(),
  cityId: integer('city_id')
    .references(() => cities.id, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull(),
  description: text('description').notNull(),
  image: text('image').notNull(),
  approxPricePkr: integer('approx_price_pkr').default(850).notNull(),
});

export const itinerary = pgTable('itinerary', {
  id: serial('id').primaryKey(),
  cityId: integer('city_id')
    .references(() => cities.id, { onDelete: 'cascade' })
    .notNull(),
  dayNo: integer('day_no').notNull(),
  title: text('title').notNull(),
  plan: text('plan').notNull(),
});

export const budgetPlans = pgTable('budget_plans', {
  id: serial('id').primaryKey(),
  cityId: integer('city_id')
    .references(() => cities.id, { onDelete: 'cascade' })
    .notNull(),
  level: text('level').notNull(), // 'Economy' | 'Standard' | 'Luxury'
  hotelCost: integer('hotel_cost').notNull(),
  transportCost: integer('transport_cost').notNull(),
  foodCost: integer('food_cost').notNull(),
  ticketCost: integer('ticket_cost').notNull(),
});

export const hotels = pgTable('hotels', {
  id: serial('id').primaryKey(),
  cityId: integer('city_id')
    .references(() => cities.id, { onDelete: 'cascade' })
    .notNull(),
  name: text('name').notNull(),
  pricePerNight: integer('price_per_night').notNull(),
  rating: doublePrecision('rating').notNull(),
  image: text('image').notNull(),
  tier: text('tier').default('Standard').notNull(),
});

export const transportOptions = pgTable('transport_options', {
  id: serial('id').primaryKey(),
  cityId: integer('city_id')
    .references(() => cities.id, { onDelete: 'cascade' })
    .notNull(),
  type: text('type').notNull(), // 'Bus' | 'Train' | 'Flight' | 'Jeep'
  route: text('route').notNull(),
  approxFare: integer('approx_fare').notNull(),
});

export const flights = pgTable('flights', {
  id: serial('id').primaryKey(),
  fromAirportId: integer('from_airport_id')
    .references(() => airports.id)
    .notNull(),
  toAirportId: integer('to_airport_id')
    .references(() => airports.id)
    .notNull(),
  airline: text('airline').notNull(),
  flightNo: text('flight_no').notNull(),
  departureTime: text('departure_time').notNull(),
  arrivalTime: text('arrival_time').notNull(),
  duration: text('duration').notNull(),
  stops: text('stops').notNull(), // 'Direct' | '1 Stop'
  flightClass: text('flight_class').notNull(), // 'Economy' | 'Business'
  fare: integer('fare').notNull(), // PKR
  baggageNote: text('baggage_note').default('20kg checked + 7kg cabin').notNull(),
  isInternational: boolean('is_international').default(false).notNull(),
  isSample: boolean('is_sample').default(true).notNull(),
});

export const cityImages = pgTable('city_images', {
  id: serial('id').primaryKey(),
  cityId: integer('city_id')
    .references(() => cities.id, { onDelete: 'cascade' })
    .notNull(),
  imagePath: text('image_path').notNull(),
  caption: text('caption').notNull(),
  altText: text('alt_text').notNull(),
  isCover: boolean('is_cover').default(false).notNull(),
  sortOrder: integer('sort_order').default(1).notNull(),
  credit: text('credit').default('SafarPakistan Editorial Archive').notNull(),
});

export const guides = pgTable('guides', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  experienceYears: integer('experience_years').default(3).notNull(),
  languages: text('languages').notNull(),
  citiesCovered: text('cities_covered').notNull(),
  feePerDay: integer('fee_per_day').default(6500).notNull(),
  rating: doublePrecision('rating').default(4.8).notNull(),
  approved: boolean('approved').default(false).notNull(),
  available: boolean('available').default(true).notNull(),
  bio: text('bio').default('').notNull(),
});

export const bookings = pgTable('bookings', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id)
    .notNull(),
  cityId: integer('city_id')
    .references(() => cities.id)
    .notNull(),
  guideId: integer('guide_id').references(() => guides.id),
  flightId: integer('flight_id').references(() => flights.id),
  returnFlightId: integer('return_flight_id').references(() => flights.id),
  hotelName: text('hotel_name').default('Standard City Partner').notNull(),
  transportPref: text('transport_pref').default('Private Van / Coach').notNull(),
  budgetLevel: text('budget_level').default('Standard').notNull(),
  startDate: text('start_date').notNull(),
  days: integer('days').notNull(),
  persons: integer('persons').notNull(),
  totalCost: integer('total_cost').notNull(),
  status: text('status').default('Upcoming').notNull(), // 'Upcoming' | 'Completed' | 'Cancelled' | 'Refund Requested'
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const payments = pgTable('payments', {
  id: serial('id').primaryKey(),
  bookingId: integer('booking_id')
    .references(() => bookings.id, { onDelete: 'cascade' })
    .notNull(),
  amount: integer('amount').notNull(),
  method: text('method').notNull(), // 'JazzCash' | 'Easypaisa' | 'Card'
  status: text('status').default('Pending').notNull(), // 'Pending' | 'Paid' | 'Failed' | 'Refunded'
  referenceCode: text('reference_code').notNull(),
  paidAt: timestamp('paid_at'),
});

export const messages = pgTable('messages', {
  id: serial('id').primaryKey(),
  senderId: integer('sender_id')
    .references(() => users.id)
    .notNull(),
  receiverId: integer('receiver_id')
    .references(() => users.id)
    .notNull(),
  bookingId: integer('booking_id')
    .references(() => bookings.id, { onDelete: 'cascade' })
    .notNull(),
  message: text('message').notNull(),
  sentAt: timestamp('sent_at').defaultNow().notNull(),
  isRead: boolean('is_read').default(false).notNull(),
});

export const reviews = pgTable('reviews', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id)
    .notNull(),
  cityId: integer('city_id').references(() => cities.id, { onDelete: 'cascade' }),
  guideId: integer('guide_id').references(() => guides.id, { onDelete: 'cascade' }),
  rating: integer('rating').notNull(),
  comment: text('comment').notNull(),
  approved: boolean('approved').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const wishlist = pgTable(
  'wishlist',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    cityId: integer('city_id')
      .references(() => cities.id, { onDelete: 'cascade' })
      .notNull(),
  },
  (table) => [uniqueIndex('wishlist_user_city_idx').on(table.userId, table.cityId)],
);

export const citiesRelations = relations(cities, ({ one, many }) => ({
  nearestAirport: one(airports, {
    fields: [cities.nearestAirportId],
    references: [airports.id],
  }),
  places: many(places),
  foodItems: many(foodItems),
  itinerary: many(itinerary),
  budgetPlans: many(budgetPlans),
  hotels: many(hotels),
  transportOptions: many(transportOptions),
  cityImages: many(cityImages),
  reviews: many(reviews),
}));

export const guidesRelations = relations(guides, ({ one, many }) => ({
  user: one(users, {
    fields: [guides.userId],
    references: [users.id],
  }),
  reviews: many(reviews),
}));
