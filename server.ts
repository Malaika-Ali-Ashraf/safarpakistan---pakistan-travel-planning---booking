import express from 'express';
import fs from 'fs';
import path from 'path';
import { and, asc, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm';
import * as dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { db } from './src/db/index.ts';
import {
  airports,
  bookings,
  budgetPlans,
  cities,
  cityImages,
  countries,
  flights,
  foodItems,
  guides,
  hotels,
  itinerary,
  messages,
  payments,
  places,
  reviews,
  transportOptions,
  users,
  wishlist,
} from './src/db/schema.ts';
import { ensureSeeded } from './src/db/seed.ts';
import { optionalAuth, requireAdmin, requireAuth, type AuthRequest } from './src/middleware/auth.ts';
import { handleArtworkRequest } from './src/routes/artwork.ts';

dotenv.config();

const uploadsBaseDir = path.resolve(process.cwd(), 'public', 'uploads');
fs.mkdirSync(uploadsBaseDir, { recursive: true });

const app = express();
app.use(express.json({ limit: '4mb' }));
app.use('/uploads', express.static(uploadsBaseDir));
app.use('/uploads', (_req, res) => {
  res.status(404).end();
});

let seedPromise: Promise<void> | null = null;
function initSeedOnce(): Promise<void> {
  if (!seedPromise) {
    seedPromise = ensureSeeded().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}

function isSafeMediaUrl(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'SafarPakistan API' });
});

app.get('/api/artwork/:theme/:slug', handleArtworkRequest);

app.use('/api', async (_req, res, next) => {
  try {
    await initSeedOnce();
    next();
  } catch (err) {
    console.error('Seed initialization failed:', err);
    res.status(500).json({ error: 'Database initialization failed. Please try again.' });
  }
});

// Public bootstrap payload
app.get('/api/bootstrap', optionalAuth, async (req: AuthRequest, res) => {
  try {
    const [allCountries, allAirports, allCities, allBudgets, allGuides, recentReviewsRows] = await Promise.all([
      db.select().from(countries).orderBy(asc(countries.name)),
      db.select().from(airports).orderBy(asc(airports.iataCode)),
      db.select().from(cities).orderBy(asc(cities.id)),
      db.select().from(budgetPlans),
      db
        .select({
          guide: guides,
          user: {
            id: users.id,
            name: users.name,
            photo: users.photo,
            phone: users.phone,
            bio: users.bio,
          },
        })
        .from(guides)
        .innerJoin(users, eq(guides.userId, users.id))
        .where(eq(guides.approved, true))
        .orderBy(desc(guides.rating)),
      db
        .select({
          id: reviews.id,
          rating: reviews.rating,
          comment: reviews.comment,
          createdAt: reviews.createdAt,
          cityId: reviews.cityId,
          guideId: reviews.guideId,
          reviewerName: users.name,
          reviewerCountry: users.country,
          reviewerType: users.travelerType,
          cityName: cities.name,
          citySlug: cities.slug,
        })
        .from(reviews)
        .innerJoin(users, eq(reviews.userId, users.id))
        .leftJoin(cities, eq(reviews.cityId, cities.id))
        .where(eq(reviews.approved, true))
        .orderBy(desc(reviews.createdAt))
        .limit(8),
    ]);

    const airportMap = new Map(allAirports.map((a) => [a.id, a]));
    const budgetByCity = new Map<number, typeof allBudgets>();
    for (const b of allBudgets) {
      const list = budgetByCity.get(b.cityId) ?? [];
      list.push(b);
      budgetByCity.set(b.cityId, list);
    }

    const enrichedCities = allCities.map((c) => {
      const cityBudgets = budgetByCity.get(c.id) ?? [];
      const standard = cityBudgets.find((b) => b.level === 'Standard') ?? cityBudgets[0];
      const economy = cityBudgets.find((b) => b.level === 'Economy') ?? cityBudgets[0];
      const economyDaily = economy ? economy.hotelCost + economy.transportCost + economy.foodCost + economy.ticketCost : 8000;
      const standardDaily = standard ? standard.hotelCost + standard.transportCost + standard.foodCost + standard.ticketCost : 18000;
      return {
        ...c,
        nearestAirport: c.nearestAirportId ? airportMap.get(c.nearestAirportId) ?? null : null,
        economyDailyPkr: economyDaily,
        standardDailyPkr: standardDaily,
        budgetTier: economyDaily <= 8500 ? 'Economy' : standardDaily <= 23000 ? 'Standard' : 'Luxury',
      };
    });

    let currentUserData = null;
    let wishlistCityIds: number[] = [];
    if (req.dbUser) {
      const [wishRows, guideRow] = await Promise.all([
        db.select().from(wishlist).where(eq(wishlist.userId, req.dbUser.id)),
        db.select().from(guides).where(eq(guides.userId, req.dbUser.id)).limit(1),
      ]);
      wishlistCityIds = wishRows.map((w) => w.cityId);
      currentUserData = {
        ...req.dbUser,
        guideProfile: guideRow[0] ?? null,
      };
    }

    res.json({
      countries: allCountries,
      airports: allAirports,
      cities: enrichedCities,
      guides: allGuides.map((g) => ({
        ...g.guide,
        name: g.user.name,
        photo: g.user.photo,
        phone: g.user.phone,
        userBio: g.user.bio,
      })),
      recentReviews: recentReviewsRows,
      currentUser: currentUserData,
      wishlistCityIds,
    });
  } catch (error) {
    console.error('Bootstrap error:', error);
    res.status(500).json({ error: 'Failed to load travel catalog.' });
  }
});

// City Detail
app.get('/api/cities/:slug', async (req, res) => {
  try {
    const slug = String(req.params.slug);
    const cityRows = await db.select().from(cities).where(eq(cities.slug, slug)).limit(1);
    if (cityRows.length === 0) {
      res.status(404).json({ error: 'City not found' });
      return;
    }
    const city = cityRows[0];

    const [
      cityImageRows,
      placeRows,
      foodRows,
      itineraryRows,
      budgetRows,
      hotelRows,
      transportRows,
      airportRow,
      reviewRows,
      allGuideRows,
      allAirports,
    ] = await Promise.all([
      db.select().from(cityImages).where(eq(cityImages.cityId, city.id)).orderBy(asc(cityImages.sortOrder)),
      db.select().from(places).where(eq(places.cityId, city.id)).orderBy(asc(places.id)),
      db.select().from(foodItems).where(eq(foodItems.cityId, city.id)).orderBy(asc(foodItems.id)),
      db.select().from(itinerary).where(eq(itinerary.cityId, city.id)).orderBy(asc(itinerary.dayNo)),
      db.select().from(budgetPlans).where(eq(budgetPlans.cityId, city.id)),
      db.select().from(hotels).where(eq(hotels.cityId, city.id)).orderBy(asc(hotels.pricePerNight)),
      db.select().from(transportOptions).where(eq(transportOptions.cityId, city.id)),
      city.nearestAirportId
        ? db.select().from(airports).where(eq(airports.id, city.nearestAirportId)).limit(1)
        : Promise.resolve([]),
      db
        .select({
          id: reviews.id,
          rating: reviews.rating,
          comment: reviews.comment,
          createdAt: reviews.createdAt,
          reviewerName: users.name,
          reviewerCountry: users.country,
          reviewerType: users.travelerType,
        })
        .from(reviews)
        .innerJoin(users, eq(reviews.userId, users.id))
        .where(and(eq(reviews.cityId, city.id), eq(reviews.approved, true)))
        .orderBy(desc(reviews.createdAt)),
      db
        .select({
          guide: guides,
          user: { id: users.id, name: users.name, photo: users.photo, phone: users.phone },
        })
        .from(guides)
        .innerJoin(users, eq(guides.userId, users.id))
        .where(eq(guides.approved, true)),
      db.select().from(airports),
    ]);

    const airportMap = new Map(allAirports.map((a) => [a.id, a]));
    let availableFlights: Array<typeof flights.$inferSelect & { fromAirport?: typeof airports.$inferSelect; toAirport?: typeof airports.$inferSelect }> = [];
    if (city.nearestAirportId) {
      const flightRows = await db
        .select()
        .from(flights)
        .where(or(eq(flights.toAirportId, city.nearestAirportId), eq(flights.fromAirportId, city.nearestAirportId)));
      availableFlights = flightRows.map((f) => ({
        ...f,
        fromAirport: airportMap.get(f.fromAirportId),
        toAirport: airportMap.get(f.toAirportId),
      }));
    }

    const matchingGuides = allGuideRows
      .filter((g) => g.guide.citiesCovered.toLowerCase().includes(city.name.toLowerCase()))
      .map((g) => ({ ...g.guide, name: g.user.name, photo: g.user.photo, phone: g.user.phone }));

    res.json({
      city,
      nearestAirport: airportRow[0] ?? null,
      images: cityImageRows,
      places: placeRows,
      foodItems: foodRows,
      itinerary: itineraryRows,
      budgetPlans: budgetRows,
      hotels: hotelRows,
      transportOptions: transportRows,
      flights: availableFlights,
      guides: matchingGuides.length > 0 ? matchingGuides : allGuideRows.slice(0, 3).map((g) => ({ ...g.guide, name: g.user.name, photo: g.user.photo, phone: g.user.phone })),
      reviews: reviewRows,
    });
  } catch (error) {
    console.error('City detail error:', error);
    res.status(500).json({ error: 'Failed to load city details.' });
  }
});

// Flight Search
app.get('/api/flights', async (req, res) => {
  try {
    const fromCode = typeof req.query.from === 'string' ? req.query.from.trim().toUpperCase() : '';
    const toCode = typeof req.query.to === 'string' ? req.query.to.trim().toUpperCase() : '';
    const flightClass = typeof req.query.flightClass === 'string' ? req.query.flightClass.trim() : '';
    const mode = typeof req.query.mode === 'string' ? req.query.mode.trim() : 'all';

    const allAirports = await db.select().from(airports);
    const airportById = new Map(allAirports.map((a) => [a.id, a]));
    const airportByCode = new Map(allAirports.map((a) => [a.iataCode, a]));

    const allFlights = await db.select().from(flights).orderBy(asc(flights.fare));

    const filtered = allFlights
      .map((f) => ({
        ...f,
        fromAirport: airportById.get(f.fromAirportId),
        toAirport: airportById.get(f.toAirportId),
      }))
      .filter((f) => {
        if (fromCode && airportByCode.has(fromCode) && f.fromAirport?.iataCode !== fromCode) return false;
        if (toCode && airportByCode.has(toCode) && f.toAirport?.iataCode !== toCode) return false;
        if (flightClass && flightClass !== 'All' && f.flightClass !== flightClass) return false;
        if (mode === 'domestic' && f.isInternational) return false;
        if (mode === 'international' && !f.isInternational) return false;
        return true;
      });

    res.json({ flights: filtered, airports: allAirports });
  } catch (error) {
    console.error('Flight search error:', error);
    res.status(500).json({ error: 'Failed to search flights.' });
  }
});

// Guides directory & detail
app.get('/api/guides', async (_req, res) => {
  try {
    const rows = await db
      .select({
        guide: guides,
        user: { id: users.id, name: users.name, photo: users.photo, phone: users.phone, bio: users.bio },
      })
      .from(guides)
      .innerJoin(users, eq(guides.userId, users.id))
      .where(eq(guides.approved, true))
      .orderBy(desc(guides.rating));

    const allReviews = await db
      .select({
        id: reviews.id,
        guideId: reviews.guideId,
        rating: reviews.rating,
        comment: reviews.comment,
        createdAt: reviews.createdAt,
        reviewerName: users.name,
        reviewerCountry: users.country,
      })
      .from(reviews)
      .innerJoin(users, eq(reviews.userId, users.id))
      .where(eq(reviews.approved, true))
      .orderBy(desc(reviews.createdAt));

    res.json({
      guides: rows.map((r) => ({
        ...r.guide,
        name: r.user.name,
        photo: r.user.photo,
        phone: r.user.phone,
        reviews: allReviews.filter((rev) => rev.guideId === r.guide.id),
      })),
    });
  } catch (error) {
    console.error('Guides error:', error);
    res.status(500).json({ error: 'Failed to load guides.' });
  }
});

// Current User Profile & Onboarding
app.get('/api/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const u = req.dbUser!;
    const [wishRows, guideRow, countryRow] = await Promise.all([
      db.select().from(wishlist).where(eq(wishlist.userId, u.id)),
      db.select().from(guides).where(eq(guides.userId, u.id)).limit(1),
      db.select().from(countries).where(eq(countries.name, u.country)).limit(1),
    ]);
    res.json({
      user: { ...u, guideProfile: guideRow[0] ?? null },
      wishlistCityIds: wishRows.map((w) => w.cityId),
      countryInfo: countryRow[0] ?? null,
    });
  } catch (error) {
    console.error('Profile fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch user profile.' });
  }
});

app.put('/api/me', requireAuth, async (req: AuthRequest, res) => {
  try {
    const u = req.dbUser!;
    const body = req.body as Record<string, unknown>;
    const name = typeof body.name === 'string' && body.name.trim() ? body.name.trim().slice(0, 100) : u.name;
    const phone = typeof body.phone === 'string' ? body.phone.trim().slice(0, 40) : u.phone;
    const bio = typeof body.bio === 'string' ? body.bio.trim().slice(0, 600) : u.bio;
    const photo = typeof body.photo === 'string' && isSafeMediaUrl(body.photo.trim()) ? body.photo.trim() : u.photo;
    const travelerType = body.travelerType === 'Foreign' ? 'Foreign' : 'Pakistani';
    let country = travelerType === 'Pakistani' ? 'Pakistan' : (typeof body.country === 'string' ? body.country.trim() : u.country);
    if (travelerType === 'Foreign' && (!country || country === 'Pakistan')) {
      res.status(400).json({ error: 'Foreign travelers must select their country.' });
      return;
    }

    const preferredLanguage = body.preferredLanguage === 'ur' ? 'ur' : 'en';
    const requestedRole = body.role === 'guide' ? 'guide' : body.role === 'traveler' ? 'traveler' : u.role;
    const finalRole = u.role === 'admin' ? 'admin' : requestedRole;

    const [updated] = await db
      .update(users)
      .set({
        name,
        phone,
        bio,
        photo,
        travelerType,
        country,
        preferredLanguage,
        role: finalRole,
        onboardingCompleted: true,
      })
      .where(eq(users.id, u.id))
      .returning();

    let guideProfile = null;
    if (finalRole === 'guide') {
      const guideData = (body.guideProfile ?? {}) as Record<string, unknown>;
      const exp = Math.max(0, Math.min(50, Number(guideData.experienceYears ?? 2) || 2));
      const languages = typeof guideData.languages === 'string' && guideData.languages.trim() ? guideData.languages.trim() : 'English, Urdu';
      const citiesCovered = typeof guideData.citiesCovered === 'string' && guideData.citiesCovered.trim() ? guideData.citiesCovered.trim() : 'Islamabad, Hunza';
      const feePerDay = Math.max(1500, Math.min(50000, Number(guideData.feePerDay ?? 6500) || 6500));
      const guideBio = typeof guideData.bio === 'string' && guideData.bio.trim() ? guideData.bio.trim() : bio || 'Local verified tour guide.';

      const existingGuide = await db.select().from(guides).where(eq(guides.userId, u.id)).limit(1);
      if (existingGuide.length > 0) {
        const [gUpdated] = await db
          .update(guides)
          .set({
            experienceYears: exp,
            languages,
            citiesCovered,
            feePerDay,
            bio: guideBio,
            available: typeof guideData.available === 'boolean' ? guideData.available : existingGuide[0].available,
          })
          .where(eq(guides.id, existingGuide[0].id))
          .returning();
        guideProfile = gUpdated;
      } else {
        const [gCreated] = await db
          .insert(guides)
          .values({
            userId: u.id,
            experienceYears: exp,
            languages,
            citiesCovered,
            feePerDay,
            bio: guideBio,
            approved: false,
            available: true,
          })
          .returning();
        guideProfile = gCreated;
      }
    }

    res.json({ user: { ...updated, guideProfile } });
  } catch (error) {
    console.error('Profile update error:', error);
    res.status(500).json({ error: 'Failed to update profile.' });
  }
});

// Wishlist Toggle
app.post('/api/wishlist/toggle', requireAuth, async (req: AuthRequest, res) => {
  try {
    const cityId = Number(req.body?.cityId);
    if (!Number.isInteger(cityId) || cityId <= 0) {
      res.status(400).json({ error: 'Invalid city ID.' });
      return;
    }

    const existing = await db
      .select()
      .from(wishlist)
      .where(and(eq(wishlist.userId, req.dbUser!.id), eq(wishlist.cityId, cityId)))
      .limit(1);

    if (existing.length > 0) {
      await db.delete(wishlist).where(eq(wishlist.id, existing[0].id));
      res.json({ saved: false });
    } else {
      await db.insert(wishlist).values({ userId: req.dbUser!.id, cityId });
      res.json({ saved: true });
    }
  } catch (error) {
    console.error('Wishlist error:', error);
    res.status(500).json({ error: 'Failed to update wishlist.' });
  }
});

// Bookings List (for Traveler or Guide)
app.get('/api/bookings', requireAuth, async (req: AuthRequest, res) => {
  try {
    const u = req.dbUser!;
    const guideRow = await db.select().from(guides).where(eq(guides.userId, u.id)).limit(1);
    const guideId = guideRow[0]?.id;

    const bookingRows = await db
      .select()
      .from(bookings)
      .where(guideId ? or(eq(bookings.userId, u.id), eq(bookings.guideId, guideId)) : eq(bookings.userId, u.id))
      .orderBy(desc(bookings.createdAt));

    if (bookingRows.length === 0) {
      res.json({ bookings: [] });
      return;
    }

    const [allCities, allGuides, allUsers, allFlights, allAirports, allPayments, msgRows] = await Promise.all([
      db.select().from(cities),
      db.select().from(guides),
      db.select({ id: users.id, name: users.name, email: users.email, phone: users.phone, country: users.country, travelerType: users.travelerType }).from(users),
      db.select().from(flights),
      db.select().from(airports),
      db.select().from(payments).where(inArray(payments.bookingId, bookingRows.map((b) => b.id))),
      db.select().from(messages).where(inArray(messages.bookingId, bookingRows.map((b) => b.id))),
    ]);

    const cityMap = new Map(allCities.map((c) => [c.id, c]));
    const userMap = new Map(allUsers.map((us) => [us.id, us]));
    const guideMap = new Map(allGuides.map((g) => [g.id, { ...g, user: userMap.get(g.userId) }]));
    const airportMap = new Map(allAirports.map((a) => [a.id, a]));
    const flightMap = new Map(
      allFlights.map((f) => [
        f.id,
        { ...f, fromAirport: airportMap.get(f.fromAirportId), toAirport: airportMap.get(f.toAirportId) },
      ]),
    );
    const paymentMap = new Map(allPayments.map((p) => [p.bookingId, p]));

    const enriched = bookingRows.map((b) => {
      const unreadCount = msgRows.filter((m) => m.bookingId === b.id && m.receiverId === u.id && !m.isRead).length;
      return {
        ...b,
        city: cityMap.get(b.cityId) ?? null,
        traveler: userMap.get(b.userId) ?? null,
        guide: b.guideId ? guideMap.get(b.guideId) ?? null : null,
        outboundFlight: b.flightId ? flightMap.get(b.flightId) ?? null : null,
        returnFlight: b.returnFlightId ? flightMap.get(b.returnFlightId) ?? null : null,
        payment: paymentMap.get(b.id) ?? null,
        unreadCount,
      };
    });

    res.json({ bookings: enriched });
  } catch (error) {
    console.error('Bookings fetch error:', error);
    res.status(500).json({ error: 'Failed to load bookings.' });
  }
});

// Create Booking (Server-side pricing calculation)
app.post('/api/bookings', requireAuth, async (req: AuthRequest, res) => {
  try {
    const u = req.dbUser!;
    const body = req.body as Record<string, unknown>;
    const cityId = Number(body.cityId);
    const days = Math.max(1, Math.min(30, Number(body.days) || 3));
    const persons = Math.max(1, Math.min(20, Number(body.persons) || 1));
    const startDate = typeof body.startDate === 'string' && body.startDate ? body.startDate : new Date().toISOString().slice(0, 10);
    const budgetLevel = body.budgetLevel === 'Economy' || body.budgetLevel === 'Luxury' ? body.budgetLevel : 'Standard';
    const guideId = body.guideId ? Number(body.guideId) : null;
    const flightId = body.flightId ? Number(body.flightId) : null;
    const returnFlightId = body.returnFlightId ? Number(body.returnFlightId) : null;
    const hotelName = typeof body.hotelName === 'string' && body.hotelName.trim() ? body.hotelName.trim().slice(0, 120) : `${budgetLevel} Partner Hotel`;
    const transportPref = typeof body.transportPref === 'string' && body.transportPref.trim() ? body.transportPref.trim().slice(0, 120) : 'Private Coach / SUV';

    const cityRows = await db.select().from(cities).where(eq(cities.id, cityId)).limit(1);
    if (cityRows.length === 0) {
      res.status(404).json({ error: 'Selected city does not exist.' });
      return;
    }

    const plans = await db
      .select()
      .from(budgetPlans)
      .where(and(eq(budgetPlans.cityId, cityId), eq(budgetPlans.level, budgetLevel)))
      .limit(1);

    const plan = plans[0];
    const dailyPerPerson = plan ? plan.hotelCost + plan.transportCost + plan.foodCost + plan.ticketCost : 15000;
    let computedTotal = dailyPerPerson * days * persons;

    if (guideId) {
      const gRows = await db.select().from(guides).where(and(eq(guides.id, guideId), eq(guides.approved, true))).limit(1);
      if (gRows.length === 0) {
        res.status(400).json({ error: 'Selected guide is unavailable.' });
        return;
      }
      computedTotal += gRows[0].feePerDay * days;
    }

    if (flightId) {
      const fRows = await db.select().from(flights).where(eq(flights.id, flightId)).limit(1);
      if (fRows.length > 0) computedTotal += fRows[0].fare * persons;
    }

    if (returnFlightId) {
      const rfRows = await db.select().from(flights).where(eq(flights.id, returnFlightId)).limit(1);
      if (rfRows.length > 0) computedTotal += rfRows[0].fare * persons;
    }

    const [created] = await db
      .insert(bookings)
      .values({
        userId: u.id,
        cityId,
        guideId,
        flightId,
        returnFlightId,
        hotelName,
        transportPref,
        budgetLevel,
        startDate,
        days,
        persons,
        totalCost: computedTotal,
        status: 'Upcoming',
      })
      .returning();

    const defaultMethod = u.travelerType === 'Pakistani' ? 'JazzCash' : 'Card';
    const [payment] = await db
      .insert(payments)
      .values({
        bookingId: created.id,
        amount: computedTotal,
        method: defaultMethod,
        status: 'Pending',
        referenceCode: `SP-PENDING-${created.id}`,
      })
      .returning();

    res.status(201).json({ booking: created, payment });
  } catch (error) {
    console.error('Create booking error:', error);
    res.status(500).json({ error: 'Failed to create booking.' });
  }
});

// Process Payment (Demo Card / JazzCash / Easypaisa)
app.post('/api/bookings/:id/pay', requireAuth, async (req: AuthRequest, res) => {
  try {
    const bookingId = Number(req.params.id);
    const u = req.dbUser!;
    const method = req.body?.method === 'JazzCash' || req.body?.method === 'Easypaisa' ? req.body.method : 'Card';
    const simulateFail = req.body?.simulateFail === true;

    const bRows = await db.select().from(bookings).where(eq(bookings.id, bookingId)).limit(1);
    if (bRows.length === 0 || (bRows[0].userId !== u.id && u.role !== 'admin')) {
      res.status(403).json({ error: 'Not authorized to pay for this booking.' });
      return;
    }

    const status = simulateFail ? 'Failed' : 'Paid';
    const prefix = method === 'JazzCash' ? 'JC' : method === 'Easypaisa' ? 'EP' : 'CRD';
    const refCode = `SP-${prefix}-${Date.now().toString().slice(-6)}`;

    const existingPay = await db.select().from(payments).where(eq(payments.bookingId, bookingId)).limit(1);
    let paymentRow;
    if (existingPay.length > 0) {
      const [updated] = await db
        .update(payments)
        .set({
          method,
          status,
          referenceCode: refCode,
          paidAt: simulateFail ? null : new Date(),
        })
        .where(eq(payments.id, existingPay[0].id))
        .returning();
      paymentRow = updated;
    } else {
      const [inserted] = await db
        .insert(payments)
        .values({
          bookingId,
          amount: bRows[0].totalCost,
          method,
          status,
          referenceCode: refCode,
          paidAt: simulateFail ? null : new Date(),
        })
        .returning();
      paymentRow = inserted;
    }

    res.json({ payment: paymentRow });
  } catch (error) {
    console.error('Payment error:', error);
    res.status(500).json({ error: 'Failed to process payment.' });
  }
});

// Cancel & Refund Booking
app.post('/api/bookings/:id/cancel', requireAuth, async (req: AuthRequest, res) => {
  try {
    const bookingId = Number(req.params.id);
    const u = req.dbUser!;
    const bRows = await db.select().from(bookings).where(eq(bookings.id, bookingId)).limit(1);
    if (bRows.length === 0 || (bRows[0].userId !== u.id && u.role !== 'admin')) {
      res.status(403).json({ error: 'Not authorized to cancel this booking.' });
      return;
    }

    const [updatedBooking] = await db
      .update(bookings)
      .set({ status: 'Cancelled' })
      .where(eq(bookings.id, bookingId))
      .returning();

    const payRows = await db.select().from(payments).where(eq(payments.bookingId, bookingId)).limit(1);
    let updatedPay = payRows[0] ?? null;
    if (updatedPay && updatedPay.status === 'Paid') {
      const [refPay] = await db
        .update(payments)
        .set({ status: 'Refunded' })
        .where(eq(payments.id, updatedPay.id))
        .returning();
      updatedPay = refPay;
    }

    res.json({ booking: updatedBooking, payment: updatedPay });
  } catch (error) {
    console.error('Cancel booking error:', error);
    res.status(500).json({ error: 'Failed to cancel booking.' });
  }
});

// Chat Messages (opens only after a booking is made with that guide)
app.get('/api/bookings/:id/messages', requireAuth, async (req: AuthRequest, res) => {
  try {
    const bookingId = Number(req.params.id);
    const u = req.dbUser!;

    const bRows = await db.select().from(bookings).where(eq(bookings.id, bookingId)).limit(1);
    if (bRows.length === 0 || !bRows[0].guideId) {
      res.status(404).json({ error: 'Chat is only available for bookings with an assigned guide.' });
      return;
    }
    const booking = bRows[0];
    const gRows = await db.select().from(guides).where(eq(guides.id, booking.guideId!)).limit(1);
    const guideUserId = gRows[0]?.userId;

    if (booking.userId !== u.id && guideUserId !== u.id && u.role !== 'admin') {
      res.status(403).json({ error: 'Forbidden: You are not a participant of this booking chat.' });
      return;
    }

    await db
      .update(messages)
      .set({ isRead: true })
      .where(and(eq(messages.bookingId, bookingId), eq(messages.receiverId, u.id)));

    const msgRows = await db
      .select({
        id: messages.id,
        senderId: messages.senderId,
        receiverId: messages.receiverId,
        bookingId: messages.bookingId,
        message: messages.message,
        sentAt: messages.sentAt,
        isRead: messages.isRead,
        senderName: users.name,
      })
      .from(messages)
      .innerJoin(users, eq(messages.senderId, users.id))
      .where(eq(messages.bookingId, bookingId))
      .orderBy(asc(messages.sentAt));

    res.json({ messages: msgRows });
  } catch (error) {
    console.error('Fetch chat error:', error);
    res.status(500).json({ error: 'Failed to load chat history.' });
  }
});

app.post('/api/bookings/:id/messages', requireAuth, async (req: AuthRequest, res) => {
  try {
    const bookingId = Number(req.params.id);
    const u = req.dbUser!;
    const text = typeof req.body?.message === 'string' ? req.body.message.trim().slice(0, 1200) : '';
    if (!text) {
      res.status(400).json({ error: 'Message cannot be empty.' });
      return;
    }

    const bRows = await db.select().from(bookings).where(eq(bookings.id, bookingId)).limit(1);
    if (bRows.length === 0 || !bRows[0].guideId) {
      res.status(404).json({ error: 'Booking with assigned guide not found.' });
      return;
    }
    const booking = bRows[0];
    const gRows = await db.select().from(guides).where(eq(guides.id, booking.guideId!)).limit(1);
    const guideUserId = gRows[0]?.userId;

    if (!guideUserId || (booking.userId !== u.id && guideUserId !== u.id)) {
      res.status(403).json({ error: 'Not authorized to send messages on this booking.' });
      return;
    }

    const receiverId = u.id === booking.userId ? guideUserId : booking.userId;

    const [created] = await db
      .insert(messages)
      .values({
        senderId: u.id,
        receiverId,
        bookingId,
        message: text,
        isRead: false,
      })
      .returning();

    res.status(201).json({
      message: {
        ...created,
        senderName: u.name,
      },
    });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ error: 'Failed to send message.' });
  }
});

// Reviews
app.post('/api/reviews', requireAuth, async (req: AuthRequest, res) => {
  try {
    const u = req.dbUser!;
    const cityId = req.body?.cityId ? Number(req.body.cityId) : null;
    const guideId = req.body?.guideId ? Number(req.body.guideId) : null;
    const rating = Math.max(1, Math.min(5, Number(req.body?.rating) || 5));
    const comment = typeof req.body?.comment === 'string' ? req.body.comment.trim().slice(0, 800) : '';

    if (!comment || (!cityId && !guideId)) {
      res.status(400).json({ error: 'Please include a rating, destination or guide, and comment.' });
      return;
    }

    const [created] = await db
      .insert(reviews)
      .values({
        userId: u.id,
        cityId,
        guideId,
        rating,
        comment,
        approved: true,
      })
      .returning();

    if (guideId) {
      const guideRevs = await db.select({ rating: reviews.rating }).from(reviews).where(eq(reviews.guideId, guideId));
      const avg = guideRevs.reduce((acc, r) => acc + r.rating, 0) / Math.max(1, guideRevs.length);
      await db.update(guides).set({ rating: Number(avg.toFixed(1)) }).where(eq(guides.id, guideId));
    }

    res.status(201).json({
      review: {
        ...created,
        reviewerName: u.name,
        reviewerCountry: u.country,
        reviewerType: u.travelerType,
      },
    });
  } catch (error) {
    console.error('Create review error:', error);
    res.status(500).json({ error: 'Failed to submit review.' });
  }
});

// Admin Overview & Management
app.get('/api/admin/overview', requireAuth, requireAdmin, async (_req, res) => {
  try {
    const [allUsers, allCities, allAirports, allFlights, allGuides, allBookings, allPayments, allReviews, allImages] = await Promise.all([
      db.select().from(users).orderBy(desc(users.createdAt)),
      db.select().from(cities).orderBy(asc(cities.id)),
      db.select().from(airports).orderBy(asc(airports.iataCode)),
      db.select().from(flights).orderBy(asc(flights.id)),
      db
        .select({
          guide: guides,
          user: { id: users.id, name: users.name, email: users.email, phone: users.phone },
        })
        .from(guides)
        .innerJoin(users, eq(guides.userId, users.id)),
      db.select().from(bookings).orderBy(desc(bookings.createdAt)),
      db.select().from(payments),
      db
        .select({
          review: reviews,
          userName: users.name,
          cityName: cities.name,
        })
        .from(reviews)
        .innerJoin(users, eq(reviews.userId, users.id))
        .leftJoin(cities, eq(reviews.cityId, cities.id))
        .orderBy(desc(reviews.createdAt)),
      db.select().from(cityImages).orderBy(asc(cityImages.cityId), asc(cityImages.sortOrder)),
    ]);

    const travelerUsers = allUsers.filter((u) => u.role === 'traveler');
    const pakistaniCount = travelerUsers.filter((u) => u.travelerType === 'Pakistani').length;
    const foreignUsers = travelerUsers.filter((u) => u.travelerType === 'Foreign');
    const countryBreakdown: Record<string, number> = {};
    for (const fu of foreignUsers) {
      countryBreakdown[fu.country] = (countryBreakdown[fu.country] ?? 0) + 1;
    }
    const topForeignCountries = Object.entries(countryBreakdown)
      .map(([country, count]) => ({ country, count }))
      .sort((a, b) => b.count - a.count);

    const paidRevenue = allPayments.filter((p) => p.status === 'Paid').reduce((sum, p) => sum + p.amount, 0);

    const cityBookingCounts: Record<number, number> = {};
    for (const b of allBookings) {
      cityBookingCounts[b.cityId] = (cityBookingCounts[b.cityId] ?? 0) + 1;
    }
    const cityMap = new Map(allCities.map((c) => [c.id, c]));
    const userMap = new Map(allUsers.map((u) => [u.id, u]));
    const paymentMap = new Map(allPayments.map((p) => [p.bookingId, p]));
    const airportMap = new Map(allAirports.map((a) => [a.id, a]));

    const topDestinations = Object.entries(cityBookingCounts)
      .map(([cid, count]) => ({ city: cityMap.get(Number(cid))?.name ?? 'Unknown', count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    res.json({
      stats: {
        totalUsers: allUsers.length,
        totalBookings: allBookings.length,
        totalRevenue: paidRevenue,
        pakistaniTravelers: pakistaniCount,
        foreignTravelers: foreignUsers.length,
        topForeignCountries,
        topDestinations,
      },
      guides: allGuides.map((g) => ({ ...g.guide, name: g.user.name, email: g.user.email, phone: g.user.phone })),
      bookings: allBookings.map((b) => ({
        ...b,
        cityName: cityMap.get(b.cityId)?.name ?? '',
        travelerName: userMap.get(b.userId)?.name ?? '',
        travelerCountry: userMap.get(b.userId)?.country ?? '',
        payment: paymentMap.get(b.id) ?? null,
      })),
      cities: allCities,
      cityImages: allImages,
      airports: allAirports,
      flights: allFlights.map((f) => ({
        ...f,
        fromIata: airportMap.get(f.fromAirportId)?.iataCode ?? '',
        toIata: airportMap.get(f.toAirportId)?.iataCode ?? '',
      })),
      reviews: allReviews.map((r) => ({ ...r.review, userName: r.userName, cityName: r.cityName })),
    });
  } catch (error) {
    console.error('Admin overview error:', error);
    res.status(500).json({ error: 'Failed to load admin overview.' });
  }
});

app.post('/api/admin/guides/:id/decision', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const approved = req.body?.approved === true;
    const [updated] = await db.update(guides).set({ approved }).where(eq(guides.id, id)).returning();
    if (!updated) {
      res.status(404).json({ error: 'Guide not found.' });
      return;
    }
    res.json({ guide: updated });
  } catch (error) {
    console.error('Guide decision error:', error);
    res.status(500).json({ error: 'Failed to update guide approval.' });
  }
});

app.post('/api/admin/cities', requireAuth, requireAdmin, async (req, res) => {
  try {
    const b = req.body as Record<string, unknown>;
    const name = String(b.name || '').trim();
    if (!name) {
      res.status(400).json({ error: 'City name is required.' });
      return;
    }
    const slug = (String(b.slug || name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')) || `city-${Date.now()}`;
    const region = b.region === 'Central' || b.region === 'South' || b.region === 'West' ? b.region : 'North';
    const coverImage = typeof b.coverImage === 'string' && isSafeMediaUrl(b.coverImage)
      ? b.coverImage
      : `/api/artwork/${region.toLowerCase()}/${slug}?label=${encodeURIComponent(name)}`;

    const [created] = await db
      .insert(cities)
      .values({
        slug,
        name,
        nameUr: String(b.nameUr || name),
        region,
        description: String(b.description || `Discover scenic landmarks and heritage in ${name}.`),
        descriptionUr: String(b.descriptionUr || ''),
        bestSeason: String(b.bestSeason || 'March – October'),
        recommendedDays: Math.max(1, Number(b.recommendedDays) || 3),
        coverImage,
        nearestAirportId: b.nearestAirportId ? Number(b.nearestAirportId) : null,
        lat: Number(b.lat) || 33.68,
        lng: Number(b.lng) || 73.04,
        weatherSummary: String(b.weatherSummary || 'Clear scenic weather'),
        weatherTempC: Number(b.weatherTempC) || 22,
        safetyTips: String(b.safetyTips || 'Keep ID handy and follow local road advisories.'),
        emergencyNumbers: String(b.emergencyNumbers || 'Police: 15 · Rescue: 1122'),
        thingsToDo: Array.isArray(b.thingsToDo) ? (b.thingsToDo as string[]) : ['Heritage Sightseeing', 'Local Bazaar Walk', 'Regional Cuisine'],
        isNew: Boolean(b.isNew ?? true),
      })
      .returning();

    await db.insert(cityImages).values({
      cityId: created.id,
      imagePath: coverImage,
      caption: `${name} Overview`,
      altText: `${name} scenic view`,
      isCover: true,
      sortOrder: 1,
      credit: 'Admin Upload',
    });

    await db.insert(budgetPlans).values([
      { cityId: created.id, level: 'Economy', hotelCost: 4000, transportCost: 2000, foodCost: 1400, ticketCost: 500 },
      { cityId: created.id, level: 'Standard', hotelCost: 9500, transportCost: 4200, foodCost: 2600, ticketCost: 1000 },
      { cityId: created.id, level: 'Luxury', hotelCost: 22000, transportCost: 9000, foodCost: 4800, ticketCost: 1800 },
    ]);

    res.status(201).json({ city: created });
  } catch (error) {
    console.error('Admin create city error:', error);
    res.status(500).json({ error: 'Failed to create city.' });
  }
});

app.put('/api/admin/cities/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const b = req.body as Record<string, unknown>;
    const updates: Partial<typeof cities.$inferInsert> = {};
    if (typeof b.name === 'string' && b.name.trim()) updates.name = b.name.trim();
    if (typeof b.region === 'string') updates.region = b.region;
    if (typeof b.description === 'string') updates.description = b.description;
    if (typeof b.bestSeason === 'string') updates.bestSeason = b.bestSeason;
    if (b.recommendedDays !== undefined) updates.recommendedDays = Math.max(1, Number(b.recommendedDays) || 3);
    if (typeof b.coverImage === 'string' && isSafeMediaUrl(b.coverImage)) updates.coverImage = b.coverImage;
    if (b.nearestAirportId !== undefined) updates.nearestAirportId = b.nearestAirportId ? Number(b.nearestAirportId) : null;

    const [updated] = await db.update(cities).set(updates).where(eq(cities.id, id)).returning();
    res.json({ city: updated });
  } catch (error) {
    console.error('Admin update city error:', error);
    res.status(500).json({ error: 'Failed to update city.' });
  }
});

app.delete('/api/admin/cities/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    await db.delete(cities).where(eq(cities.id, id));
    res.json({ ok: true });
  } catch (error) {
    console.error('Admin delete city error:', error);
    res.status(500).json({ error: 'Cannot delete city with active bookings.' });
  }
});

app.post('/api/admin/cities/:id/images', requireAuth, requireAdmin, async (req, res) => {
  try {
    const cityId = Number(req.params.id);
    const b = req.body as Record<string, unknown>;
    const imagePath = String(b.imagePath || '').trim();
    if (!isSafeMediaUrl(imagePath)) {
      res.status(400).json({ error: 'Provide a valid http/https or local image path.' });
      return;
    }
    const isCover = b.isCover === true;
    if (isCover) {
      await db.update(cityImages).set({ isCover: false }).where(eq(cityImages.cityId, cityId));
      await db.update(cities).set({ coverImage: imagePath }).where(eq(cities.id, cityId));
    }
    const [created] = await db
      .insert(cityImages)
      .values({
        cityId,
        imagePath,
        caption: String(b.caption || 'City gallery view').slice(0, 140),
        altText: String(b.altText || b.caption || 'City view').slice(0, 140),
        isCover,
        sortOrder: Number(b.sortOrder) || 10,
        credit: String(b.credit || 'Admin Upload').slice(0, 100),
      })
      .returning();
    res.status(201).json({ image: created });
  } catch (error) {
    console.error('Admin add city image error:', error);
    res.status(500).json({ error: 'Failed to add city image.' });
  }
});

app.get('/api/admin/cities/:id/details', requireAuth, requireAdmin, async (req, res) => {
  try {
    const cityId = Number(req.params.id);
    if (!Number.isInteger(cityId) || cityId <= 0) {
      res.status(400).json({ error: 'Invalid city ID.' });
      return;
    }
    const [placeRows, foodRows, hotelRows, imageRows] = await Promise.all([
      db.select().from(places).where(eq(places.cityId, cityId)).orderBy(asc(places.id)),
      db.select().from(foodItems).where(eq(foodItems.cityId, cityId)).orderBy(asc(foodItems.id)),
      db.select().from(hotels).where(eq(hotels.cityId, cityId)).orderBy(asc(hotels.id)),
      db.select().from(cityImages).where(eq(cityImages.cityId, cityId)).orderBy(asc(cityImages.sortOrder)),
    ]);
    res.json({ places: placeRows, foodItems: foodRows, hotels: hotelRows, images: imageRows });
  } catch (error) {
    console.error('Admin city details error:', error);
    res.status(500).json({ error: 'Failed to load city items.' });
  }
});

app.post('/api/admin/upload-image', requireAuth, requireAdmin, async (req, res) => {
  try {
    const b = req.body as Record<string, unknown>;
    const cityId = Number(b.cityId);
    if (!Number.isInteger(cityId) || cityId <= 0) {
      res.status(400).json({ error: 'Valid cityId is required.' });
      return;
    }

    const cityRows = await db.select().from(cities).where(eq(cities.id, cityId)).limit(1);
    if (cityRows.length === 0) {
      res.status(404).json({ error: 'City not found.' });
      return;
    }
    const city = cityRows[0];

    const dataUrl = typeof b.dataUrl === 'string' ? b.dataUrl.trim() : '';
    const match = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    if (!match) {
      res.status(400).json({ error: 'Upload must be a valid JPEG, PNG, or WebP image.' });
      return;
    }

    const rawExt = match[1].toLowerCase();
    const ext = rawExt === 'jpeg' ? 'jpg' : rawExt;
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length === 0 || buffer.length > 2 * 1024 * 1024) {
      res.status(400).json({ error: 'Image size must be under 2 MB.' });
      return;
    }

    const safeSlug = city.slug.toLowerCase().replace(/[^a-z0-9-]/g, '') || 'city';
    const cityDir = path.resolve(uploadsBaseDir, 'cities', safeSlug);
    if (!cityDir.startsWith(uploadsBaseDir + path.sep)) {
      res.status(400).json({ error: 'Invalid upload directory.' });
      return;
    }
    await fs.promises.mkdir(cityDir, { recursive: true });

    const fileName = `img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
    const targetFilePath = path.resolve(cityDir, fileName);
    if (!targetFilePath.startsWith(cityDir + path.sep)) {
      res.status(400).json({ error: 'Invalid file destination.' });
      return;
    }

    await fs.promises.writeFile(targetFilePath, buffer);
    const imagePath = `/uploads/cities/${safeSlug}/${fileName}`;

    const targetType =
      b.targetType === 'place' || b.targetType === 'food' || b.targetType === 'hotel' ? b.targetType : 'gallery';
    const targetId = b.targetId ? Number(b.targetId) : null;
    const setAsCover = b.setAsCover === true;
    const caption = String(b.caption || `${city.name} Photo`).trim().slice(0, 140) || `${city.name} Photo`;
    const altText = String(b.altText || caption).trim().slice(0, 140);
    const credit = String(b.credit || 'Uploaded by Admin').trim().slice(0, 100);

    if (targetType === 'place' && targetId) {
      await db.update(places).set({ image: imagePath }).where(and(eq(places.id, targetId), eq(places.cityId, cityId)));
    } else if (targetType === 'food' && targetId) {
      await db.update(foodItems).set({ image: imagePath }).where(and(eq(foodItems.id, targetId), eq(foodItems.cityId, cityId)));
    } else if (targetType === 'hotel' && targetId) {
      await db.update(hotels).set({ image: imagePath }).where(and(eq(hotels.id, targetId), eq(hotels.cityId, cityId)));
    }

    if (setAsCover) {
      await db.update(cityImages).set({ isCover: false }).where(eq(cityImages.cityId, cityId));
      await db.update(cities).set({ coverImage: imagePath }).where(eq(cities.id, cityId));
    }

    const existingImgs = await db.select({ id: cityImages.id }).from(cityImages).where(eq(cityImages.cityId, cityId));
    const [createdImage] = await db
      .insert(cityImages)
      .values({
        cityId,
        imagePath,
        caption,
        altText,
        isCover: setAsCover,
        sortOrder: setAsCover ? 1 : existingImgs.length + 2,
        credit,
      })
      .returning();

    res.status(201).json({ imagePath, cityImage: createdImage, targetType, targetId });
  } catch (error) {
    console.error('Admin image upload error:', error);
    res.status(500).json({ error: 'Failed to upload image file.' });
  }
});

app.put('/api/admin/city-images/:id/cover', requireAuth, requireAdmin, async (req, res) => {
  try {
    const imageId = Number(req.params.id);
    const rows = await db.select().from(cityImages).where(eq(cityImages.id, imageId)).limit(1);
    if (rows.length === 0) {
      res.status(404).json({ error: 'Image not found.' });
      return;
    }
    const img = rows[0];
    await db.update(cityImages).set({ isCover: false }).where(eq(cityImages.cityId, img.cityId));
    await db.update(cityImages).set({ isCover: true }).where(eq(cityImages.id, imageId));
    await db.update(cities).set({ coverImage: img.imagePath }).where(eq(cities.id, img.cityId));
    res.json({ ok: true });
  } catch (error) {
    console.error('Set cover error:', error);
    res.status(500).json({ error: 'Failed to set cover image.' });
  }
});

app.put('/api/admin/city-images/:id/reorder', requireAuth, requireAdmin, async (req, res) => {
  try {
    const imageId = Number(req.params.id);
    const direction = req.body?.direction === 'up' ? 'up' : 'down';
    const rows = await db.select().from(cityImages).where(eq(cityImages.id, imageId)).limit(1);
    if (rows.length === 0) {
      res.status(404).json({ error: 'Image not found.' });
      return;
    }
    const current = rows[0];
    const siblings = await db
      .select()
      .from(cityImages)
      .where(eq(cityImages.cityId, current.cityId))
      .orderBy(asc(cityImages.sortOrder), asc(cityImages.id));

    const idx = siblings.findIndex((s) => s.id === current.id);
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (idx === -1 || swapIdx < 0 || swapIdx >= siblings.length) {
      res.json({ ok: true });
      return;
    }

    const neighbor = siblings[swapIdx];
    await db.update(cityImages).set({ sortOrder: neighbor.sortOrder }).where(eq(cityImages.id, current.id));
    await db.update(cityImages).set({ sortOrder: current.sortOrder }).where(eq(cityImages.id, neighbor.id));
    res.json({ ok: true });
  } catch (error) {
    console.error('Reorder city image error:', error);
    res.status(500).json({ error: 'Failed to reorder image.' });
  }
});

app.delete('/api/admin/city-images/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    await db.delete(cityImages).where(eq(cityImages.id, Number(req.params.id)));
    res.json({ ok: true });
  } catch (error) {
    console.error('Delete city image error:', error);
    res.status(500).json({ error: 'Failed to delete image.' });
  }
});

app.post('/api/admin/flights', requireAuth, requireAdmin, async (req, res) => {
  try {
    const b = req.body as Record<string, unknown>;
    const [created] = await db
      .insert(flights)
      .values({
        fromAirportId: Number(b.fromAirportId),
        toAirportId: Number(b.toAirportId),
        airline: String(b.airline || 'PIA'),
        flightNo: String(b.flightNo || 'PK-901'),
        departureTime: String(b.departureTime || '10:00'),
        arrivalTime: String(b.arrivalTime || '11:30'),
        duration: String(b.duration || '1h 30m'),
        stops: String(b.stops || 'Direct'),
        flightClass: b.flightClass === 'Business' ? 'Business' : 'Economy',
        fare: Math.max(3000, Number(b.fare) || 21000),
        baggageNote: String(b.baggageNote || '20kg checked + 7kg cabin'),
        isInternational: Boolean(b.isInternational),
        isSample: true,
      })
      .returning();
    res.status(201).json({ flight: created });
  } catch (error) {
    console.error('Admin add flight error:', error);
    res.status(500).json({ error: 'Failed to add flight.' });
  }
});

app.delete('/api/admin/flights/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    await db.delete(flights).where(eq(flights.id, Number(req.params.id)));
    res.json({ ok: true });
  } catch (error) {
    console.error('Admin delete flight error:', error);
    res.status(500).json({ error: 'Cannot delete flight referenced by a booking.' });
  }
});

app.put('/api/admin/bookings/:id/status', requireAuth, requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const status = String(req.body?.status || 'Upcoming');
    const [updated] = await db.update(bookings).set({ status }).where(eq(bookings.id, id)).returning();
    res.json({ booking: updated });
  } catch (error) {
    console.error('Admin booking status error:', error);
    res.status(500).json({ error: 'Failed to update booking status.' });
  }
});

app.delete('/api/admin/reviews/:id', requireAuth, requireAdmin, async (req, res) => {
  try {
    await db.delete(reviews).where(eq(reviews.id, Number(req.params.id)));
    res.json({ ok: true });
  } catch (error) {
    console.error('Admin delete review error:', error);
    res.status(500).json({ error: 'Failed to delete review.' });
  }
});

// Vite / Static Serving
const PORT = 3000;
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vitePromise = createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });

    app.use(async (req, res, next) => {
      try {
        const vite = await vitePromise;
        vite.middlewares(req, res, next);
      } catch (err) {
        next(err);
      }
    });
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SafarPakistan server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
