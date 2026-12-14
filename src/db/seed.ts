import fs from 'fs';
import path from 'path';
import { and, count, eq, gt, like, or } from 'drizzle-orm';
import { db } from './index.ts';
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
} from './schema.ts';
import { artworkUrl, GENERATED_PHOTOS, SEED_AIRPORTS, SEED_COUNTRIES } from './seedData.ts';

interface CitySeedInput {
  slug: string;
  name: string;
  nameUr: string;
  region: 'North' | 'Central' | 'South' | 'West';
  description: string;
  descriptionUr: string;
  bestSeason: string;
  recommendedDays: number;
  coverImage: string;
  nearestAirportIata: string;
  lat: number;
  lng: number;
  weatherSummary: string;
  weatherTempC: number;
  safetyTips: string;
  emergencyNumbers: string;
  thingsToDo: string[];
  isNew: boolean;
  places: Array<{ name: string; description: string; category: string; image?: string }>;
  foods: Array<{ name: string; description: string; approxPricePkr: number; image?: string }>;
  itinerary: Array<{ dayNo: number; title: string; plan: string }>;
  budgets: {
    Economy: [number, number, number, number];
    Standard: [number, number, number, number];
    Luxury: [number, number, number, number];
  };
  hotels: Array<{ name: string; pricePerNight: number; rating: number; tier: string; image?: string }>;
  transports: Array<{ type: string; route: string; approxFare: number }>;
  galleryCaptions: string[];
}

const CITIES_SEED: CitySeedInput[] = [
  {
    slug: 'hunza',
    name: 'Hunza',
    nameUr: 'وادی ہنزہ',
    region: 'North',
    description:
      'High-altitude Karakoram valley renowned for turquoise Attabad Lake, centuries-old Baltit and Altit Forts, terraced apricot orchards, and sweeping views of Rakaposhi and Ultar Sar.',
    descriptionUr: 'وادی ہنزہ قراقرم کے بلند پہاڑوں، عطا آباد جھیل، بلتت قلعہ اور خوبانی کے باغات کے لیے مشہور ہے۔',
    bestSeason: 'April – October (Apricot Blossom in April, Autumn Gold in October)',
    recommendedDays: 5,
    coverImage: GENERATED_PHOTOS.hunza,
    nearestAirportIata: 'GIL',
    lat: 36.3167,
    lng: 74.65,
    weatherSummary: 'Crisp mountain sunshine with cool evening breeze',
    weatherTempC: 16,
    safetyTips: 'Carry warm windproof layers year-round; check Karakoram Highway advisories during monsoon rains; keep cash PKR as mountain ATMs can run offline.',
    emergencyNumbers: 'Police: 15 · GB Rescue: 1122 · Hunza Tourist Desk: +92 5813 920110',
    thingsToDo: ['Boating on Attabad Lake', 'Sunset at Duikar Eagle’s Nest', 'Walk across Hussaini Suspension Bridge', 'Guided tour of Baltit Fort', 'Drive toward Khunjerab Pass'],
    isNew: false,
    places: [
      { name: 'Attabad Lake', description: 'Brilliant turquoise glacial lake framed by steep Karakoram cliffs with jet-ski and wooden boat rides.', category: 'Lake', image: GENERATED_PHOTOS.hunza },
      { name: 'Baltit Fort', description: '700-year-old Tibetan-influenced royal fortress perched above Karimabad overlooking Ultar glacier.', category: 'Heritage', image: GENERATED_PHOTOS.baltitFort },
      { name: 'Passu Cones & Hussaini Bridge', description: 'Iconic serrated cathedral peaks rising above the Hunza River and historic suspension footbridge.', category: 'Alpine Peak', image: GENERATED_PHOTOS.deosai },
    ],
    foods: [
      { name: 'Chapshuro', description: 'Crisp pan-baked meat pie seasoned with local mountain herbs and yak or beef filling.', approxPricePkr: 650, image: GENERATED_PHOTOS.foodChapliKabab },
      { name: 'Walnut & Apricot Cake', description: 'Fresh Karimabad bakery specialty served with roasted Hunza walnut butter and herbal tumoro tea.', approxPricePkr: 500, image: GENERATED_PHOTOS.foodSweets },
      { name: 'Harissa & Mamtu', description: 'Steamed Karakoram dumplings paired with slow-cooked spiced meat porridge.', approxPricePkr: 950, image: GENERATED_PHOTOS.foodKarahiNihari },
    ],
    itinerary: [
      { dayNo: 1, title: 'Arrival via Gilgit & Karimabad Walk', plan: 'Arrive at Gilgit Airport or drive KKH with Rakaposhi viewpoint stop; check into Karimabad and sunset at Duikar.' },
      { dayNo: 2, title: 'Baltit & Altit Heritage Forts', plan: 'Morning guided tour of Altit Royal Garden and Baltit Fort, followed by local artisan bazaar and walnut cake tasting.' },
      { dayNo: 3, title: 'Attabad Lake & Passu Cones', plan: 'Boat cruise across Attabad Lake, cross Hussaini Suspension Bridge, and photograph Passu Cathedral peaks.' },
      { dayNo: 4, title: 'Hopar Glacier or Khunjerab Day Trip', plan: 'Guided 4x4 excursion to Borith Lake and Passu Glacier or high-altitude drive toward Khunjerab National Park.' },
      { dayNo: 5, title: 'Morning Orchards & Departure', plan: 'Collect dried apricots and mountain honey before returning to Gilgit or driving south via Chilas/Naran.' },
    ],
    budgets: { Economy: [4500, 3000, 1800, 900], Standard: [11000, 6500, 3200, 1500], Luxury: [28000, 14000, 6000, 2500] },
    hotels: [
      { name: 'Serena Altit Fort Residence', pricePerNight: 29500, rating: 4.9, tier: 'Luxury', image: GENERATED_PHOTOS.hotelHeritage },
      { name: 'Darbar Hotel Karimabad', pricePerNight: 12500, rating: 4.6, tier: 'Standard', image: GENERATED_PHOTOS.hotelHostel },
      { name: 'Eagle’s Nest Duikar Lodge', pricePerNight: 6800, rating: 4.5, tier: 'Economy', image: GENERATED_PHOTOS.hotelCottage },
    ],
    transports: [
      { type: 'Flight', route: 'Islamabad (ISB) → Gilgit (GIL) + 2h Jeep', approxFare: 23500 },
      { type: 'Bus', route: 'NATCO Executive Coach Islamabad → Karimabad (16h)', approxFare: 5200 },
      { type: 'Jeep', route: 'Private Prado / Coaster Day Charter', approxFare: 12000 },
    ],
    galleryCaptions: ['Attabad Lake & Karakoram reflection', 'Baltit Fort overlooking Karimabad', 'Passu Cones along Karakoram Highway', 'Apricot blossoms in Altit orchards', 'Duikar Eagle’s Nest golden hour'],
  },
  {
    slug: 'skardu',
    name: 'Skardu',
    nameUr: 'اسکردو بلتستان',
    region: 'North',
    description:
      'Gateway to K2 and the Baltoro Glacier, offering serene Lower & Upper Kachura lakes, the cold desert dunes of Sarfaranga, ancient Shigar Fort, and the vast Deosai Plains.',
    descriptionUr: 'اسکردو کے ٹو کا دروازہ ہے جہاں شنگریلا جھیل، دیوسائی میدان اور شگر فورٹ واقع ہیں۔',
    bestSeason: 'May – September (Deosai wildflower bloom July–August)',
    recommendedDays: 5,
    coverImage: GENERATED_PHOTOS.skardu,
    nearestAirportIata: 'KDU',
    lat: 35.2971,
    lng: 75.6333,
    weatherSummary: 'Clear alpine sky, crisp mornings',
    weatherTempC: 15,
    safetyTips: 'Skardu flights are strictly visual-weather dependent; build a 1-day buffer before international connections. Carry sunscreen and hydration for high-altitude Deosai.',
    emergencyNumbers: 'Police: 15 · Rescue: 1122 · Skardu Tourist Helpline: +92 5815 920234',
    thingsToDo: ['Boating at Upper Kachura Lake', '4x4 Safari across Deosai National Park', 'Sunset dunes at Sarfaranga Cold Desert', 'Heritage tour of Shigar Fort', 'Hike to Kharpocho Fort'],
    isNew: false,
    places: [
      { name: 'Shangrila & Upper Kachura Lake', description: 'Mirror-still alpine lakes framed by crimson pagoda roofs and apricot groves.', category: 'Lake', image: GENERATED_PHOTOS.skardu },
      { name: 'Deosai National Park', description: 'Second-highest plateau on Earth at 4,114m, home to Sheosar Lake and Himalayan brown bears.', category: 'Plateau', image: GENERATED_PHOTOS.deosai },
      { name: 'Shigar Fort (Fong-Khar)', description: '17th-century Balti palace meticulously restored along the glacial Shigar River.', category: 'Heritage', image: GENERATED_PHOTOS.hotelHeritage },
    ],
    foods: [
      { name: 'Mamtu Dumplings', description: 'Handmade steamed dumplings stuffed with spiced minced lamb and mountain scallions.', approxPricePkr: 800, image: GENERATED_PHOTOS.foodKarahiNihari },
      { name: 'Balti Prapu', description: 'Traditional hand-rolled buckwheat pasta simmered with walnut paste and crushed apricot kernels.', approxPricePkr: 700, image: GENERATED_PHOTOS.cuisine },
      { name: 'Butter Salt Tea (Payoo Cha)', description: 'Warming pink-tinted high-altitude tea whisked with yak butter and sea salt.', approxPricePkr: 300, image: GENERATED_PHOTOS.foodChaiPakora },
    ],
    itinerary: [
      { dayNo: 1, title: 'Flight to Skardu & Kachura Lakes', plan: 'Scenic morning flight past Nanga Parbat to KDU; visit Shangrila Resort and walk to serene Upper Kachura Lake.' },
      { dayNo: 2, title: 'Shigar Fort & Sarfaranga Cold Desert', plan: 'Explore 400-year-old Shigar Fort, Amburiq Mosque, and sunset camel/quad rides at Sarfaranga dunes.' },
      { dayNo: 3, title: 'Deosai Plains & Sheosar Lake', plan: 'Full-day 4x4 crossing over Sadpara Lake into Deosai Plains to Bara Pani and Sheosar Lake.' },
      { dayNo: 4, title: 'Manthoka Waterfall & Kharpocho', plan: 'Morning drive to Kharmang valley’s Manthoka Waterfall; late afternoon climb to Kharpocho Fort.' },
      { dayNo: 5, title: 'Bazaar & Return Flight', plan: 'Pick up Balti gemstones and dried sea-buckthorn before catching morning flight to Islamabad.' },
    ],
    budgets: { Economy: [4800, 3500, 1700, 1000], Standard: [12000, 7500, 3000, 1800], Luxury: [31000, 15000, 5800, 3000] },
    hotels: [
      { name: 'Serena Shigar Fort', pricePerNight: 32000, rating: 4.9, tier: 'Luxury', image: GENERATED_PHOTOS.hotelHeritage },
      { name: 'Shangrila Resort Skardu', pricePerNight: 19000, rating: 4.7, tier: 'Standard', image: GENERATED_PHOTOS.hotelCottage },
      { name: 'K2 Motel Skardu', pricePerNight: 6500, rating: 4.4, tier: 'Economy', image: GENERATED_PHOTOS.hotelHostel },
    ],
    transports: [
      { type: 'Flight', route: 'Islamabad (ISB) → Skardu (KDU) (1h Scenic)', approxFare: 24500 },
      { type: 'Jeep', route: 'Deosai 4x4 Land Cruiser Full Day', approxFare: 14500 },
      { type: 'Bus', route: 'Skardu Express via Jaglot Road', approxFare: 5800 },
    ],
    galleryCaptions: ['Upper Kachura Lake pine reflection', 'Sarfaranga high-altitude desert dunes', 'Deosai Plains & Sheosar Lake', 'Shigar Fort courtyard', 'Kharpocho cliff viewpoint over Indus'],
  },
  {
    slug: 'swat',
    name: 'Swat',
    nameUr: 'وادی سوات',
    region: 'North',
    description:
      'Known as the Switzerland of the East, Swat blends emerald pine slopes at Malam Jabba, foaming glacial waters in Kalam, Ushu Forest, and 2,000-year-old Gandhara Buddhist stupas in Mingora.',
    descriptionUr: 'وادی سوات مالم جبہ کے سرسبز پہاڑوں، کالام دریا اور گندھارا تہذیب کے آثار کے لیے مشہور ہے۔',
    bestSeason: 'March – October (Snow sports Jan–Feb at Malam Jabba)',
    recommendedDays: 4,
    coverImage: GENERATED_PHOTOS.swat,
    nearestAirportIata: 'PEW',
    lat: 35.2227,
    lng: 72.4258,
    weatherSummary: 'Fresh alpine mist and pine breeze',
    weatherTempC: 19,
    safetyTips: 'Use 4x4 vehicles above Kalam toward Mahodand Lake; motorway M-16 reaches Chakdara smoothly from Islamabad.',
    emergencyNumbers: 'Police: 15 · Swat Rescue: 1122 · Tourist Police: 1422',
    thingsToDo: ['Chairlift & zipline at Malam Jabba', '4x4 drive to Mahodand Lake', 'Explore Butkara Buddhist Stupa', 'Walk through Ushu cedar forest', 'Shop Swati shawls in Mingora'],
    isNew: false,
    places: [
      { name: 'Malam Jabba Ski Resort', description: 'High-altitude pine ridge at 2,804m featuring chairlifts, ziplining, and winter ski slopes.', category: 'Hill Resort', image: GENERATED_PHOTOS.swat },
      { name: 'Kalam & Mahodand Lake', description: 'Lush conifer valley leading to crystal glacial Mahodand Lake flanked by waterfalls.', category: 'Valley & Lake', image: GENERATED_PHOTOS.kalamMahodandBoats },
      { name: 'Butkara I & Udegram Stupas', description: 'UNESCO-significant Gandhara Buddhist sanctuary ruins dating back to the 2nd century BCE.', category: 'Heritage', image: GENERATED_PHOTOS.taxila },
    ],
    foods: [
      { name: 'Fresh River Swat Trout', description: 'Whole rainbow trout pan-fried in lemon, crushed coriander, and garlic served riverside in Bahrain.', approxPricePkr: 1400, image: GENERATED_PHOTOS.foodTrout },
      { name: 'Peshawari Chapli Kabab', description: 'Crisp spiced minced beef patties cooked with pomegranate seeds and fresh tomatoes.', approxPricePkr: 750, image: GENERATED_PHOTOS.foodChapliKabab },
      { name: 'Kabuli Pulao', description: 'Fragrant rice steamed with tender lamb, caramelized carrots, and sweet raisins.', approxPricePkr: 950, image: GENERATED_PHOTOS.foodBiryaniPulao },
    ],
    itinerary: [
      { dayNo: 1, title: 'Swat Motorway to Mingora & Fizagat', plan: 'Drive via M-1 & Swat Expressway to Mingora; visit Swat Museum and Butkara Stupa before sunset.' },
      { dayNo: 2, title: 'Malam Jabba Ridge Adventure', plan: 'Ride the scenic chairlift above pine forests, try the mountain zipline, and enjoy ridge-top lunch.' },
      { dayNo: 3, title: 'Bahrain Riverside to Kalam & Ushu', plan: 'Stop for freshly grilled trout in Bahrain and continue along the Swat River into Kalam and Ushu Forest.' },
      { dayNo: 4, title: 'Mahodand Lake & Return', plan: 'Morning 4x4 excursion to Mahodand Lake boating pier, then begin afternoon return journey.' },
    ],
    budgets: { Economy: [4000, 2600, 1600, 700], Standard: [9500, 5000, 2800, 1200], Luxury: [23000, 10500, 4800, 2000] },
    hotels: [
      { name: 'Pearl Continental Malam Jabba', pricePerNight: 25000, rating: 4.8, tier: 'Luxury', image: GENERATED_PHOTOS.hotelCottage },
      { name: 'Swat Serena Hotel Saidu Sharif', pricePerNight: 16500, rating: 4.7, tier: 'Standard', image: GENERATED_PHOTOS.hotelHeritage },
      { name: 'Walnut Heights Kalam', pricePerNight: 5500, rating: 4.3, tier: 'Economy', image: GENERATED_PHOTOS.hotelHostel },
    ],
    transports: [
      { type: 'Bus', route: 'Daewoo / Faisal Movers Express to Mingora (4h)', approxFare: 2200 },
      { type: 'Flight', route: 'Flight to Peshawar (PEW) or ISB + Motorway Transfer', approxFare: 16000 },
      { type: 'Jeep', route: 'Kalam → Mahodand Lake 4x4 Charter', approxFare: 7500 },
    ],
    galleryCaptions: [
      'Mahodand Lake boats & snow peaks in Kalam',
      'Kalam rushing glacial river & canyon hills',
      'Kalam valley twilight riverside panorama',
      'Snow-covered Ushu cedar forest trail in Kalam',
      'Kalam winter snowfall valley & river',
    ],
  },
  {
    slug: 'naran-kaghan',
    name: 'Naran-Kaghan',
    nameUr: 'ناران کاغان',
    region: 'North',
    description:
      'Spectacular alpine corridor along the Kunhar River, anchored by legendary Lake Saif-ul-Malook, mirror-blue Lulusar Lake, and the sweeping 4,173m Babusar Top pass.',
    descriptionUr: 'ناران کاغان جھیل سیف الملوک، لولوسر جھیل اور بابوسر ٹاپ کے قدرتی نظاروں کا مرکز ہے۔',
    bestSeason: 'May – September (Babusar Pass open June–October)',
    recommendedDays: 3,
    coverImage: GENERATED_PHOTOS.naran,
    nearestAirportIata: 'ISB',
    lat: 34.9093,
    lng: 73.6507,
    weatherSummary: 'Cool alpine sun, brisk lake winds',
    weatherTempC: 14,
    safetyTips: 'Use authorized local jeeps for Saif-ul-Malook steep track; pack warm jackets even in July for Babusar Top.',
    emergencyNumbers: 'Police: 15 · Kaghan Development Authority: +92 997 430011 · Rescue: 1122',
    thingsToDo: ['Jeep ride to Lake Saif-ul-Malook', 'Whitewater rafting on Kunhar River', 'Drive over Babusar Top', 'Stop at Lulusar Lake', 'Cable car across Shogran/Siri Paye'],
    isNew: false,
    places: [
      { name: 'Lake Saif-ul-Malook', description: 'Glacial emerald basin at 3,224m framed by Malika Parbat snow ridges.', category: 'Alpine Lake', image: GENERATED_PHOTOS.naran },
      { name: 'Lulusar Lake & Babusar Top', description: 'High mountain pass connecting Kaghan Valley to Chilas and the Karakoram Highway.', category: 'Mountain Pass', image: GENERATED_PHOTOS.deosai },
      { name: 'Siri Paye Meadows (Shogran)', description: 'Verdant hilltop pasture overlooking Makra Peak accessible via pine forest jeep trail.', category: 'Meadow', image: GENERATED_PHOTOS.abbottabadThandiani },
    ],
    foods: [
      { name: 'Kunhar Grilled Trout', description: 'Charcoal-grilled local trout served with tamarind chutney and garlic naan.', approxPricePkr: 1350, image: GENERATED_PHOTOS.foodTrout },
      { name: 'Mutton Karahi', description: 'Sizzling wok-cooked mountain lamb with fresh tomatoes, green chilies, and ginger.', approxPricePkr: 1900, image: GENERATED_PHOTOS.foodKarahiNihari },
      { name: 'Pakoray & Masala Chai', description: 'Crisp chickpea fritters enjoyed hot at Babusar Top tea stalls.', approxPricePkr: 350, image: GENERATED_PHOTOS.foodChaiPakora },
    ],
    itinerary: [
      { dayNo: 1, title: 'Islamabad to Shogran & Naran', plan: 'Morning drive via Hazara Motorway and Balakot; quick jeep ascent to Siri Paye before evening arrival in Naran.' },
      { dayNo: 2, title: 'Lake Saif-ul-Malook & Kunhar Rafting', plan: 'Early 4x4 climb to Lake Saif-ul-Malook for boating, followed by afternoon river rafting and bazaar dinner.' },
      { dayNo: 3, title: 'Lulusar Lake & Babusar Top', plan: 'Scenic drive past Batakundi, Jhalkhad, Lulusar Lake, and Babusar summit before return journey.' },
    ],
    budgets: { Economy: [4200, 2800, 1500, 600], Standard: [9800, 5200, 2600, 1100], Luxury: [21000, 10000, 4500, 1800] },
    hotels: [
      { name: 'Pine Park Hotel & Cottages Shogran', pricePerNight: 18500, rating: 4.7, tier: 'Luxury', image: GENERATED_PHOTOS.hotelCottage },
      { name: 'Northern Retreat by Kunhar Naran', pricePerNight: 10500, rating: 4.5, tier: 'Standard', image: GENERATED_PHOTOS.hotelHeritage },
      { name: 'Kunhar View Lodge', pricePerNight: 5200, rating: 4.2, tier: 'Economy', image: GENERATED_PHOTOS.hotelHostel },
    ],
    transports: [
      { type: 'Jeep', route: 'Naran → Saif-ul-Malook 4x4 Round Trip', approxFare: 5500 },
      { type: 'Bus', route: 'Islamabad → Mansehra → Naran Hiace/Coaster', approxFare: 2600 },
      { type: 'Flight', route: 'Arrival at Islamabad (ISB) + 6h Hazara Motorway', approxFare: 15000 },
    ],
    galleryCaptions: ['Lake Saif-ul-Malook & Malika Parbat', 'Lulusar Lake turquoise reflections', 'Babusar Top hairpin pass', 'Shogran & Siri Paye green ridge', 'Kunhar River rapids at Naran'],
  },
  {
    slug: 'fairy-meadows',
    name: 'Fairy Meadows',
    nameUr: 'فیری میڈوز',
    region: 'North',
    description:
      'Lush subalpine grassland sitting directly beneath the towering 8,126m North Face of Nanga Parbat, reached via the legendary Raikot Bridge jeep track and pine forest trek.',
    descriptionUr: 'فیری میڈوز نانگا پربت کے دامن میں واقع ایک حسین سرسبز چراگاہ ہے جو لکڑی کی جھونپڑیوں کے لیے مشہور ہے۔',
    bestSeason: 'May – September',
    recommendedDays: 4,
    coverImage: GENERATED_PHOTOS.fairyMeadows,
    nearestAirportIata: 'GIL',
    lat: 35.3886,
    lng: 74.5789,
    weatherSummary: 'Crisp subalpine air, starry nights',
    weatherTempC: 11,
    safetyTips: 'The Raikot–Tatu jeep track is narrow and only navigated by local association drivers; wear sturdy hiking boots for the 3-hour trek.',
    emergencyNumbers: 'Police: 15 · GB Rescue: 1122 · Raikot Checkpost: +92 5812 920045',
    thingsToDo: ['Trek from Tatu Village to Fairy Meadows', 'Hike to Beyal Camp & Nanga Parbat Base', 'Bonfire under Milky Way skies', 'Reflection viewing at Reflection Pond', 'Stay in cedar wooden cottages'],
    isNew: false,
    places: [
      { name: 'Nanga Parbat Viewpoint & Reflection Pond', description: 'Unobstructed glass-like reflection of the 9th highest mountain in the world.', category: 'Viewpoint', image: GENERATED_PHOTOS.fairyMeadows },
      { name: 'Beyal Camp & Base Camp Trail', description: 'Guided alpine meadow trek passing glacier moraines to 3,967m base camp.', category: 'Trek', image: GENERATED_PHOTOS.hunzaAttabad },
      { name: 'Raikot Bridge & Tatu Gorge', description: 'Dramatic mountain jeep track carved along sheer cliffs above the Raikot stream.', category: 'Adventure', image: GENERATED_PHOTOS.mansehra },
    ],
    foods: [
      { name: 'Wood-Fired Mountain Chicken Karahi', description: 'Hearty tomato-ginger karahi cooked over cedar embers in meadow kitchens.', approxPricePkr: 1500, image: GENERATED_PHOTOS.foodKarahiNihari },
      { name: 'Buckwheat Parathas & Honey', description: 'Warm flatbread with organic wildflower honey and fried farm eggs.', approxPricePkr: 600, image: GENERATED_PHOTOS.cuisine },
      { name: 'Cardamom Milk Chai', description: 'Steaming rich milk tea served around evening campfires.', approxPricePkr: 250, image: GENERATED_PHOTOS.foodChaiPakora },
    ],
    itinerary: [
      { dayNo: 1, title: 'Raikot Bridge Arrival', plan: 'Arrive from Gilgit or via Babusar/KKH to Raikot Bridge; overnight at riverside lodge.' },
      { dayNo: 2, title: 'Tatu Jeep Track & Meadow Trek', plan: 'Morning local jeep to Tatu followed by 3-hour pine forest trek (or pony ride) into Fairy Meadows huts.' },
      { dayNo: 3, title: 'Beyal Camp & Nanga Parbat Base Camp', plan: 'Guided day hike to Beyal Camp and Nanga Parbat Viewpoint; evening bonfire beneath clear starlight.' },
      { dayNo: 4, title: 'Descent & Return', plan: 'Sunrise photography over Nanga Parbat before descending to Tatu and Raikot Bridge.' },
    ],
    budgets: { Economy: [5000, 4200, 1900, 700], Standard: [9500, 6500, 2900, 1200], Luxury: [16500, 11000, 4200, 1800] },
    hotels: [
      { name: 'Raikot Sarai Wooden Cottages', pricePerNight: 15500, rating: 4.8, tier: 'Luxury', image: GENERATED_PHOTOS.hotelCottage },
      { name: 'Fairy Meadows Cottages & Huts', pricePerNight: 8800, rating: 4.6, tier: 'Standard', image: GENERATED_PHOTOS.fairyMeadows },
      { name: 'Greenland Pine Campsite', pricePerNight: 4500, rating: 4.3, tier: 'Economy', image: GENERATED_PHOTOS.hotelHostel },
    ],
    transports: [
      { type: 'Jeep', route: 'Raikot Bridge → Tatu Village Mandatory Local 4x4', approxFare: 11500 },
      { type: 'Flight', route: 'Islamabad (ISB) → Gilgit (GIL) + 1.5h Road', approxFare: 23500 },
      { type: 'Bus', route: 'Islamabad → Chilas / Raikot Coach', approxFare: 4500 },
    ],
    galleryCaptions: ['Nanga Parbat towering above meadow huts', 'Cedar forest trail from Tatu', 'Reflection Pond at dawn', 'Raikot cliffside jeep ascent', 'Beyal Camp alpine glacier view'],
  },
  {
    slug: 'murree',
    name: 'Murree',
    nameUr: 'مری',
    region: 'North',
    description:
      'Classic pine-clad colonial hill station just an hour from Islamabad, featuring Mall Road promenades, Patriata chairlifts, Kashmir Point walks, and crisp winter snowfall.',
    descriptionUr: 'مری اسلام آباد کے قریب سرسبز صنوبر کے جنگلات، مال روڈ اور پتریاٹہ چیئر لفٹ کے لیے مشہور ہے۔',
    bestSeason: 'Year-round (Snowfall Dec–Feb, Pleasant Summer May–Aug)',
    recommendedDays: 2,
    coverImage: GENERATED_PHOTOS.murree,
    nearestAirportIata: 'ISB',
    lat: 33.907,
    lng: 73.3943,
    weatherSummary: 'Cool pine mist, mild sun',
    weatherTempC: 17,
    safetyTips: 'In heavy January snow, verify tire chains before driving past Expressway toll; book parking hotels off Mall Road.',
    emergencyNumbers: 'Police: 15 · Traffic Helpline: 1915 · Rescue: 1122',
    thingsToDo: ['Evening walk on Mall Road', 'Patriata (New Murree) cable car & chairlift', 'Pine trail hike at Pindi Point & Kashmir Point', 'Day trip to Bhurban & Nathia Gali'],
    isNew: false,
    places: [
      { name: 'Patriata Chairlift & Cable Car', description: 'Sweeping aerial gondola crossing dense blue pine valleys to Patriata summit.', category: 'Adventure', image: GENERATED_PHOTOS.murree },
      { name: 'Mall Road & GPO Chowk', description: 'Historic pedestrian promenade lined with cafés, wool shawls, and heritage stone architecture.', category: 'Landmark', image: GENERATED_PHOTOS.hotelCottage },
      { name: 'Kashmir Point & Ayubia Trail', description: 'Peaceful pine-shaded walking avenue looking out toward the Jhelum and Kashmir ridges.', category: 'Nature Walk', image: GENERATED_PHOTOS.abbottabad },
    ],
    foods: [
      { name: 'Charcoal Chicken Tikka & Naan', description: 'Smoky skewers served steaming hot along Mall Road terraces.', approxPricePkr: 850, image: GENERATED_PHOTOS.foodChapliKabab },
      { name: 'Peshawari Kahwa & Roasted Corn', description: 'Green cardamom tea and spiced charcoal-roasted bhutta.', approxPricePkr: 250, image: GENERATED_PHOTOS.foodChaiPakora },
      { name: 'Hot Chocolate & Walnut Fudge', description: 'Classic hill-station bakery favorites for chilly misty evenings.', approxPricePkr: 600, image: GENERATED_PHOTOS.foodSweets },
    ],
    itinerary: [
      { dayNo: 1, title: 'Islamabad to Murree & Mall Road', plan: 'Scenic 1.5h drive via Murree Expressway; check in at Bhurban or Pindi Point and stroll Mall Road at dusk.' },
      { dayNo: 2, title: 'Patriata Cable Car & Kashmir Point', plan: 'Morning gondola ride at Patriata followed by peaceful Kashmir Point pine walk and return to Islamabad.' },
    ],
    budgets: { Economy: [4500, 2000, 1600, 800], Standard: [10500, 4200, 2800, 1400], Luxury: [29000, 8500, 5200, 2200] },
    hotels: [
      { name: 'Pearl Continental Bhurban', pricePerNight: 31000, rating: 4.8, tier: 'Luxury', image: GENERATED_PHOTOS.hotelHeritage },
      { name: 'Lockwood Hotel Murree', pricePerNight: 11500, rating: 4.5, tier: 'Standard', image: GENERATED_PHOTOS.hotelCottage },
      { name: 'Cecil Pine Guest House', pricePerNight: 5500, rating: 4.2, tier: 'Economy', image: GENERATED_PHOTOS.hotelHostel },
    ],
    transports: [
      { type: 'Bus', route: 'Faizabad Islamabad → Murree Coaster (1.5h)', approxFare: 600 },
      { type: 'Flight', route: 'Arrival via Islamabad International (ISB) + 90m Transfer', approxFare: 14500 },
    ],
    galleryCaptions: ['Patriata cable car over pine canopy', 'Winter snowfall on GPO Mall Road', 'Bhurban ridge morning clouds', 'Kashmir Point quiet walkway', 'Pindi Point sunset terrace'],
  },
  {
    slug: 'abbottabad',
    name: 'Abbottabad',
    nameUr: 'ایبٹ آباد',
    region: 'North',
    description:
      'Clean, pine-fringed Hazara gateway nestled between lush Thandiani ridge, Ayubia National Park’s Pipeline Track, Shimla Hill, and the historic Ilyasi Mosque springs.',
    descriptionUr: 'ایبٹ آباد ٹھنڈیانی، ایوبیہ نیشنل پارک اور شملہ ہل کی وجہ سے سیاحوں کا پسندیدہ مقام ہے۔',
    bestSeason: 'March – November',
    recommendedDays: 3,
    coverImage: GENERATED_PHOTOS.abbottabad,
    nearestAirportIata: 'ISB',
    lat: 34.1688,
    lng: 73.2215,
    weatherSummary: 'Pleasant cedar air, clear hill sun',
    weatherTempC: 21,
    safetyTips: 'Use the M-15 Hazara Motorway for fast 1.5-hour access from Islamabad; roads to Thandiani are winding and steep.',
    emergencyNumbers: 'Police: 15 · Hazara Rescue: 1122 · Abbottabad Tourist Info: +92 992 9310200',
    thingsToDo: ['Drive up to Thandiani hilltop', 'Walk Ayubia Pipeline Track to Dunga Gali', 'Sunset at Shimla Hill Park', 'Visit Ilyasi Mosque mountain spring', 'Explore historic Clock Tower bazaar'],
    isNew: true,
    places: [
      { name: 'Thandiani Hill Station', description: '2,750m cool cedar summit with panoramic views of Kunhar Valley and Kashmir.', category: 'Hilltop', image: GENERATED_PHOTOS.abbottabad },
      { name: 'Ayubia Pipeline Track', description: 'Flat 4km heritage forest trail linking Dunga Gali and Ayubia through wild monkeys and firs.', category: 'Forest Trail', image: GENERATED_PHOTOS.murree },
      { name: 'Shimla Hill & Ilyasi Mosque', description: 'Beloved city overlook park and 1930s mosque built over fresh mountain spring waters.', category: 'Landmark', image: GENERATED_PHOTOS.mansehra },
    ],
    foods: [
      { name: 'Ilyasi Mosque Pakoray', description: 'Iconic crisp potato and herb pakoray served beside the cold mountain stream.', approxPricePkr: 350, image: GENERATED_PHOTOS.foodChaiPakora },
      { name: 'Hazara Chapli Kabab & Naan', description: 'Juicy spiced beef patties grilled fresh in Supply Bazaar.', approxPricePkr: 650, image: GENERATED_PHOTOS.foodChapliKabab },
      { name: 'Afghani Tikka & Green Kahwa', description: 'Tender charcoal-seared lamb skewers with lemon and hot kahwa.', approxPricePkr: 1100, image: GENERATED_PHOTOS.foodBiryaniPulao },
    ],
    itinerary: [
      { dayNo: 1, title: 'Arrival via Hazara Motorway & Shimla Hill', plan: 'Arrive via M-15; visit Ilyasi Mosque for pakoray by the stream and climb Shimla Hill for sunset.' },
      { dayNo: 2, title: 'Thandiani Cedar Summit', plan: 'Day trip up scenic hairpin roads to Thandiani forest rest house ridge, picnic beneath towering pines.' },
      { dayNo: 3, title: 'Ayubia Pipeline Track & Departure', plan: 'Morning forest walk from Dunga Gali to Ayubia and chairlift view before heading home.' },
    ],
    budgets: { Economy: [3800, 2200, 1400, 500], Standard: [8500, 4200, 2400, 1000], Luxury: [18500, 8000, 4200, 1500] },
    hotels: [
      { name: 'Hotel One by Pearl Continental Abbottabad', pricePerNight: 17500, rating: 4.7, tier: 'Luxury', image: GENERATED_PHOTOS.hotelCityLuxury },
      { name: 'Republik Hotel & Suites Mandian', pricePerNight: 8800, rating: 4.4, tier: 'Standard', image: GENERATED_PHOTOS.hotelHeritage },
      { name: 'Pineview Residency Supply', pricePerNight: 4400, rating: 4.1, tier: 'Economy', image: GENERATED_PHOTOS.hotelHostel },
    ],
    transports: [
      { type: 'Bus', route: 'Daewoo / Skyways Islamabad → Abbottabad (1h 45m)', approxFare: 1100 },
      { type: 'Flight', route: 'Islamabad (ISB) + Hazara Motorway M-15 Transfer', approxFare: 14500 },
    ],
    galleryCaptions: ['Thandiani misty pine summit', 'Ayubia Pipeline woodland trail', 'Shimla Hill cityscape sunset', 'Ilyasi Mosque fresh mountain stream', 'Historic Abbottabad bazaar clocktower'],
  },
  {
    slug: 'mansehra',
    name: 'Mansehra',
    nameUr: 'مانسہرہ',
    region: 'North',
    description:
      'Historic gateway to Kaghan Valley and the Karakoram Highway, home to 3rd-century BCE Ashoka Rock Edicts, lush Shinkiari tea gardens, and serene Siran Valley meadows.',
    descriptionUr: 'مانسہرہ وادی کاغان اور شاہراہ قراقرم کا گیٹ وے ہے جہاں شہنشاہ اشوک کے قدیم کتبے موجود ہیں۔',
    bestSeason: 'March – October',
    recommendedDays: 2,
    coverImage: GENERATED_PHOTOS.mansehra,
    nearestAirportIata: 'ISB',
    lat: 34.3313,
    lng: 73.198,
    weatherSummary: 'Mild mountain sun, fresh valley air',
    weatherTempC: 23,
    safetyTips: 'Ideal base before ascending to Naran or Siran Valley; carry light rain gear during July–August.',
    emergencyNumbers: 'Police: 15 · Rescue: 1122 · Mansehra Tourist Desk: +92 997 920088',
    thingsToDo: ['Inspect Mauryan Ashoka Rock Edicts', 'Visit Shinkiari Tea Research Gardens', 'Day trek in Siran Valley (Munda Gucha)', 'Explore Balakot & Kunhar gateway'],
    isNew: true,
    places: [
      { name: 'Ashoka Rock Edicts of Mansehra', description: 'Three monumental boulders inscribed in Kharosthi script by Emperor Ashoka in the 3rd century BCE.', category: 'Archaeology', image: GENERATED_PHOTOS.taxila },
      { name: 'Shinkiari Tea Plantations', description: 'Terraced emerald tea estates operated by Pakistan Tea Research Institute amidst Hazara hills.', category: 'Nature', image: GENERATED_PHOTOS.mansehra },
      { name: 'Siran Valley & Musa Ka Musalla', description: 'Untouched green pine valley north of Shinkiari leading toward high alpine trekking ridges.', category: 'Valley', image: GENERATED_PHOTOS.abbottabad },
    ],
    foods: [
      { name: 'Hazara Shinwari Mutton Karahi', description: 'Minimal-spice salted lamb sautéed in natural fat with black pepper and tomatoes.', approxPricePkr: 1650, image: GENERATED_PHOTOS.foodKarahiNihari },
      { name: 'Fresh Shinkiari Green Tea', description: 'Locally harvested Hazara leaf tea brewed light with mint and lemon.', approxPricePkr: 200, image: GENERATED_PHOTOS.foodChaiPakora },
      { name: 'Tandoors Roti & Saag', description: 'Winter mustard greens topped with white village butter and corn roti.', approxPricePkr: 550, image: GENERATED_PHOTOS.cuisine },
    ],
    itinerary: [
      { dayNo: 1, title: 'Ashoka Edicts & Shinkiari Tea Estates', plan: 'Arrive via Hazara Motorway; tour the ancient Ashoka Rock Edicts and stroll Shinkiari terraced tea gardens.' },
      { dayNo: 2, title: 'Siran Valley & Kaghan Gateway', plan: 'Morning excursion into Siran Valley pine streams or Balakot riverfront before onward travel.' },
    ],
    budgets: { Economy: [3400, 2000, 1300, 400], Standard: [7500, 3800, 2200, 800], Luxury: [15000, 7000, 3800, 1200] },
    hotels: [
      { name: 'Chinar Resort & Tea Garden Lodge', pricePerNight: 12500, rating: 4.5, tier: 'Luxury', image: GENERATED_PHOTOS.hotelHeritage },
      { name: 'Karwan Sarai Hotel Mansehra', pricePerNight: 7200, rating: 4.3, tier: 'Standard', image: GENERATED_PHOTOS.hotelCottage },
      { name: 'Siran Valley Guest House', pricePerNight: 3800, rating: 4.1, tier: 'Economy', image: GENERATED_PHOTOS.hotelHostel },
    ],
    transports: [
      { type: 'Bus', route: 'Islamabad → Mansehra via M-15 (2h)', approxFare: 1250 },
      { type: 'Flight', route: 'Islamabad International (ISB) + 2h Expressway', approxFare: 14800 },
    ],
    galleryCaptions: ['Ancient Ashoka Kharosthi Rock Edicts', 'Shinkiari terraced green tea slopes', 'Siran Valley pine meadows', 'Gateway bridge onto Karakoram Highway', 'Balakot Kunhar river entrance'],
  },
  {
    slug: 'peshawar',
    name: 'Peshawar',
    nameUr: 'پشاور',
    region: 'North',
    description:
      'One of South Asia’s oldest continuously inhabited cities, celebrated for legendary Qissa Khwani Bazaar, imposing Bala Hisar Fort, red-brick Islamia College, and world-class Gandhara art in Peshawar Museum.',
    descriptionUr: 'پشاور قصہ خوانی بازار، قلعہ بالا حصار، اسلامیہ کالج اور گندھارا عجائب گھر کے لیے مشہور ہے۔',
    bestSeason: 'October – April',
    recommendedDays: 3,
    coverImage: GENERATED_PHOTOS.peshawar,
    nearestAirportIata: 'PEW',
    lat: 34.0151,
    lng: 71.5249,
    weatherSummary: 'Warm dry heritage sun',
    weatherTempC: 25,
    safetyTips: 'Wear modest cultural attire inside the walled Old City and Sethi Mohallah; hire a local heritage guide to navigate hidden alleyways.',
    emergencyNumbers: 'Police: 15 · KP Rescue: 1122 · KP Tourism Helpline: 1422',
    thingsToDo: ['Stroll Qissa Khwani & Namak Mandi', 'Tour Peshawar Museum Gandhara gallery', 'Admire Mughal Mahabat Khan Mosque', 'Visit Sethi House carved wooden havelis', 'Photograph Islamia College lawn'],
    isNew: true,
    places: [
      { name: 'Qissa Khwani Bazaar & Mahabat Khan Mosque', description: 'Historic Storytellers’ Bazaar beside the 17th-century white-marble Mughal mosque.', category: 'Heritage', image: GENERATED_PHOTOS.lahoreFort },
      { name: 'Peshawar Museum', description: '1905 Victoria Hall housing the globe’s richest collection of Gandhara Buddhist stone sculptures.', category: 'Museum', image: GENERATED_PHOTOS.taxila },
      { name: 'Islamia College & Bala Hisar Fort', description: 'Iconic Mughal-Gothic red-brick campus featured on banknotes and monumental 18th-century fort.', category: 'Architecture', image: GENERATED_PHOTOS.peshawar },
    ],
    foods: [
      { name: 'Namak Mandi Rosh & Tikka', description: 'Slow-cooked tender lamb broth and salted charcoal skewers served with fresh naan.', approxPricePkr: 1500, image: GENERATED_PHOTOS.foodKarahiNihari },
      { name: 'Peshawari Chapli Kabab', description: 'Crisp skillet-fried beef patties seasoned with crushed coriander and pomegranate seeds.', approxPricePkr: 700, image: GENERATED_PHOTOS.foodChapliKabab },
      { name: 'Cardamom Green Kahwa', description: 'Traditional copper samovar green tea poured with lemon in Qissa Khwani.', approxPricePkr: 180, image: GENERATED_PHOTOS.foodChaiPakora },
    ],
    itinerary: [
      { dayNo: 1, title: 'Walled City, Sethi House & Qissa Khwani', plan: 'Walk Qissa Khwani Bazaar, marvel at carved wooden ceilings of Sethi House, and pray/visit Mahabat Khan Mosque.' },
      { dayNo: 2, title: 'Peshawar Museum & Islamia College', plan: 'Morning tour of Gandhara treasures at Peshawar Museum, followed by Islamia College lawns and Charsadda footwear craft.' },
      { dayNo: 3, title: 'Bala Hisar View & Namak Mandi Feast', plan: 'View Bala Hisar exterior, explore Khyber Gate heritage road, and dine on authentic Namak Mandi rosh.' },
    ],
    budgets: { Economy: [4000, 1800, 1500, 600], Standard: [9500, 3500, 2700, 1100], Luxury: [22000, 7500, 4800, 1600] },
    hotels: [
      { name: 'Pearl Continental Peshawar', pricePerNight: 24500, rating: 4.7, tier: 'Luxury', image: GENERATED_PHOTOS.hotelCityLuxury },
      { name: 'Shelton’s Rezidor Peshawar', pricePerNight: 9800, rating: 4.4, tier: 'Standard', image: GENERATED_PHOTOS.hotelHeritage },
      { name: 'Greens Hotel Saddar', pricePerNight: 4600, rating: 4.1, tier: 'Economy', image: GENERATED_PHOTOS.hotelHostel },
    ],
    transports: [
      { type: 'Flight', route: 'Karachi (KHI) → Peshawar (PEW) Direct', approxFare: 22500 },
      { type: 'Bus', route: 'M-1 Motorway Express Islamabad → Peshawar (2h)', approxFare: 1200 },
      { type: 'Train', route: 'Khyber Mail / Rehman Baba Express', approxFare: 3200 },
    ],
    galleryCaptions: ['Islamia College red-brick domes', 'Qissa Khwani copper tea samovars', 'Peshawar Museum Gandhara hall', 'Sethi House stained glass & cedar woodwork', 'Bala Hisar Fort battlements'],
  },
  {
    slug: 'lahore',
    name: 'Lahore',
    nameUr: 'لاہور',
    region: 'Central',
    description:
      'Pakistan’s cultural and culinary capital—where monumental Mughal masterpieces like Badshahi Mosque, Lahore Fort, and Shalimar Gardens meet vibrant Walled City alleys and rooftop Food Street.',
    descriptionUr: 'لاہور پاکستان کا ثقافتی دل ہے جہاں بادشاہی مسجد، شاہی قلعہ، شالیمار باغ اور فوڈ اسٹریٹ واقع ہیں۔',
    bestSeason: 'October – March',
    recommendedDays: 4,
    coverImage: GENERATED_PHOTOS.lahore,
    nearestAirportIata: 'LHE',
    lat: 31.5497,
    lng: 74.3436,
    weatherSummary: 'Golden heritage twilight, mild breeze',
    weatherTempC: 24,
    safetyTips: 'Use Lahore Orange Line / Speedo or ride-hailing apps to navigate; book Walled City Rangeela Rickshaw tours ahead.',
    emergencyNumbers: 'Police: 15 · Punjab Rescue: 1122 · TDCP Lahore: +92 42 9923 0000',
    thingsToDo: ['Sunset prayer view at Badshahi Mosque', 'Explore Sheesh Mahal inside Lahore Fort', 'Watch Wagah Border flag ceremony', 'Dine on Fort Road Food Street rooftops', 'Walk Delhi Gate & Wazir Khan Mosque'],
    isNew: false,
    places: [
      { name: 'Badshahi Mosque & Hazuri Bagh', description: '1673 red sandstone Mughal marvel with marble domes facing Lahore Fort across marble gardens.', category: 'Monument', image: GENERATED_PHOTOS.lahore },
      { name: 'Lahore Fort (Shahi Qila) & Sheesh Mahal', description: 'UNESCO World Heritage citadel showcasing Akbar’s brick walls and Shah Jahan’s Palace of Mirrors.', category: 'UNESCO Heritage', image: GENERATED_PHOTOS.lahoreFort },
      { name: 'Wazir Khan Mosque & Shahi Hammam', description: 'Exquisite Kashikari glazed tilework inside Delhi Gate, restored alongside historic royal baths.', category: 'Heritage', image: GENERATED_PHOTOS.multan },
    ],
    foods: [
      { name: 'Lahori Butt Karahi & Siri Paye', description: 'Butter-simmered tomato chicken karahi in Lakshmi Chowk and slow-braised morning specials.', approxPricePkr: 1400, image: GENERATED_PHOTOS.foodKarahiNihari },
      { name: 'Gawalmandi Nihari & Tawa Chicken', description: 'Rich slow-cooked beef stew with bone marrow and crisp kulcha naan.', approxPricePkr: 1100, image: GENERATED_PHOTOS.cuisine },
      { name: 'Falooda & Jalebi at Anarkali', description: 'Saffron milk vermicelli with basil seeds and hot spiral jalebis.', approxPricePkr: 450, image: GENERATED_PHOTOS.foodSweets },
    ],
    itinerary: [
      { dayNo: 1, title: 'Mughal Triangle & Fort Road Food Street', plan: 'Morning tour of Lahore Fort & Sheesh Mahal; sunset inside Badshahi Mosque followed by rooftop dinner overlooking the domes.' },
      { dayNo: 2, title: 'Walled City Delhi Gate & Wazir Khan', plan: 'Rangeela Rickshaw ride through Delhi Gate, Shahi Hammam, and vibrant Wazir Khan Mosque square.' },
      { dayNo: 3, title: 'Shalimar Gardens & Wagah Border', plan: 'Stroll terraced Mughal fountains at Shalimar Gardens, then attend the afternoon Wagah Border ceremony.' },
      { dayNo: 4, title: 'Lahore Museum & Liberty Crafts', plan: 'Explore Lahore Museum’s Fasting Buddha sculpture and shop handwoven crafts at Liberty & Anarkali.' },
    ],
    budgets: { Economy: [4500, 2000, 1600, 800], Standard: [12000, 4200, 3200, 1500], Luxury: [34000, 9500, 6500, 2500] },
    hotels: [
      { name: 'Nishat Hotel Johar Town / Gulberg', pricePerNight: 33000, rating: 4.8, tier: 'Luxury', image: GENERATED_PHOTOS.hotelCityLuxury },
      { name: 'Avari Xpress Gulberg', pricePerNight: 13500, rating: 4.5, tier: 'Standard', image: GENERATED_PHOTOS.hotelHeritage },
      { name: 'Rose Palace Hotel', pricePerNight: 5500, rating: 4.2, tier: 'Economy', image: GENERATED_PHOTOS.hotelHostel },
    ],
    transports: [
      { type: 'Flight', route: 'Karachi (KHI) → Lahore (LHE) Direct (1h 45m)', approxFare: 21500 },
      { type: 'Train', route: 'Green Line Express Islamabad / Karachi → Lahore', approxFare: 4800 },
      { type: 'Bus', route: 'Daewoo / Faisal Movers M-2 Motorway Express', approxFare: 2400 },
    ],
    galleryCaptions: ['Badshahi Mosque reflecting pool at dusk', 'Lahore Fort Alamgiri Gate', 'Wazir Khan glazed mosaic courtyard', 'Fort Road colorful haveli balconies', 'Shalimar Gardens marble cascades'],
  },
  {
    slug: 'islamabad',
    name: 'Islamabad',
    nameUr: 'اسلام آباد',
    region: 'Central',
    description:
      'Lush, modern green capital tucked against the Margalla Hills, showcasing Faisal Mosque’s tent-like marble geometry, Daman-e-Koh trails, Saidpur Heritage Village, and the Pakistan Monument.',
    descriptionUr: 'اسلام آباد مارگلہ کی پہاڑیوں کے دامن میں فیصل مسجد، دامن کوہ اور پاکستان یادگار کے لیے جانا جاتا ہے۔',
    bestSeason: 'September – April',
    recommendedDays: 3,
    coverImage: GENERATED_PHOTOS.islamabad,
    nearestAirportIata: 'ISB',
    lat: 33.6844,
    lng: 73.0479,
    weatherSummary: 'Crisp blue skies above green hills',
    weatherTempC: 23,
    safetyTips: 'Margalla Trail 3 and Trail 5 are best hiked in morning daylight with water; Islamabad ISB airport is 35 minutes via Kashmir Highway.',
    emergencyNumbers: 'Police: 15 · Rescue: 1122 · ICT Tourist Help: +92 51 910 8123',
    thingsToDo: ['Visit Faisal Mosque marble courtyard', 'Hike Margalla Hills Trail 5', 'Panoramic dinner at Daman-e-Koh', 'Tour Pakistan Monument & Lok Virsa Museum', 'Kayak at Rawal Lake'],
    isNew: false,
    places: [
      { name: 'Faisal Mosque', description: 'Iconic contemporary mosque designed by Vedat Dalokay at the foot of Margalla Hills.', category: 'Architecture', image: GENERATED_PHOTOS.islamabad },
      { name: 'Daman-e-Koh & Margalla Trail 5', description: 'Scenic hilltop overlook and forested canyon hike popular at sunrise.', category: 'Nature', image: GENERATED_PHOTOS.abbottabadThandiani },
      { name: 'Pakistan Monument & Lok Virsa', description: 'Petal-shaped national monument on Shakarparian Hill and ethnographic heritage museum.', category: 'Monument', image: GENERATED_PHOTOS.pakistanMonument },
    ],
    foods: [
      { name: 'Chaye Khana & F-6 Bistro', description: 'Artisanal parathas, Kashmiri chai, and contemporary Pakistani platters.', approxPricePkr: 1300, image: GENERATED_PHOTOS.foodChaiPakora },
      { name: 'Saidpur Village Afghan Platter', description: 'Saffron rice, mantu, and charcoal kebab beneath historic hillside shrines.', approxPricePkr: 1700, image: GENERATED_PHOTOS.cuisine },
      { name: 'Savour Pulao', description: 'Capital’s beloved spiced chicken pulao with shami kabab.', approxPricePkr: 550, image: GENERATED_PHOTOS.foodBiryaniPulao },
    ],
    itinerary: [
      { dayNo: 1, title: 'Faisal Mosque & Saidpur Village', plan: 'Arrive at ISB; tour Faisal Mosque, explore restored Saidpur Village pottery lanes, and sunset at Daman-e-Koh.' },
      { dayNo: 2, title: 'Margalla Hike & Lok Virsa Heritage', plan: 'Morning hike on Trail 5, afternoon visit to Pakistan Monument and Lok Virsa regional pavilions.' },
      { dayNo: 3, title: 'Rawal Lake & Centaurus / F-7', plan: 'Boating at Lake View Park, lunch at Gol Market F-7, and onward flight or northern departure.' },
    ],
    budgets: { Economy: [4800, 2200, 1700, 700], Standard: [13000, 4500, 3200, 1200], Luxury: [35000, 9500, 6200, 2000] },
    hotels: [
      { name: 'Islamabad Serena Hotel', pricePerNight: 42000, rating: 4.9, tier: 'Luxury', image: GENERATED_PHOTOS.hotelCityLuxury },
      { name: 'Ramada by Wyndham Islamabad', pricePerNight: 18500, rating: 4.6, tier: 'Standard', image: GENERATED_PHOTOS.hotelHeritage },
      { name: 'Envoy Continental Blue Area', pricePerNight: 6800, rating: 4.3, tier: 'Economy', image: GENERATED_PHOTOS.hotelHostel },
    ],
    transports: [
      { type: 'Flight', route: 'Karachi (KHI) → Islamabad (ISB) Direct (2h)', approxFare: 22000 },
      { type: 'Bus', route: 'Metro Bus / Daewoo Terminal Express', approxFare: 1500 },
    ],
    galleryCaptions: ['Faisal Mosque marble spires against Margalla', 'Daman-e-Koh golden sunset overlook', 'Pakistan Monument blooming petals', 'Saidpur heritage stone courtyard', 'Margalla Hills forest Trail 5'],
  },
  {
    slug: 'taxila',
    name: 'Taxila',
    nameUr: 'ٹیکسلا',
    region: 'Central',
    description:
      'UNESCO World Heritage cradle of Gandhara civilization, preserving the Taxila Museum, monumental Dharmarajika Stupa, hillside Jaulian University ruins, and Mohra Moradu monastery.',
    descriptionUr: 'ٹیکسلا گندھارا تہذیب اور بدھ مت کی قدیم درسگاہوں دھرم راجیکا اسٹوپا اور جولیاں کے لیے عالمی شہرت رکھتا ہے۔',
    bestSeason: 'October – April',
    recommendedDays: 2,
    coverImage: GENERATED_PHOTOS.taxila,
    nearestAirportIata: 'ISB',
    lat: 33.7463,
    lng: 72.7874,
    weatherSummary: 'Mild sunny heritage plains',
    weatherTempC: 24,
    safetyTips: 'Just 45 minutes west of Islamabad along GT Road; carry sun hat and walking shoes for outdoor excavation sites.',
    emergencyNumbers: 'Police: 15 · Rescue: 1122 · Taxila Museum Office: +92 51 931 4022',
    thingsToDo: ['Tour Taxila Archaeological Museum', 'Walk Dharmarajika Stupa complex', 'Climb to Jaulian Buddhist Monastery', 'Explore Sirkap Greek-planned city', 'See black-stone carving workshops'],
    isNew: true,
    places: [
      { name: 'Taxila Museum', description: 'World-renowned museum exhibiting stucco Buddha heads, Mauryan coins, and gold relics.', category: 'Museum', image: GENERATED_PHOTOS.peshawar },
      { name: 'Dharmarajika & Sirkap Ruins', description: 'Massive circular stupa built by Ashoka and gridded Indo-Greek city streets.', category: 'UNESCO Site', image: GENERATED_PHOTOS.taxila },
      { name: 'Jaulian & Mohra Moradu', description: 'Hilltop ancient Buddhist monastic university with preserved stucco relief panels.', category: 'Monastery', image: GENERATED_PHOTOS.baltitFort },
    ],
    foods: [
      { name: 'Potohar Tikka & Tandoori Roti', description: 'Smoky roadside charcoal mutton and chicken served along Khanpur turnoff.', approxPricePkr: 1100, image: GENERATED_PHOTOS.foodChapliKabab },
      { name: 'Khanpur Blood Oranges (Seasonal)', description: 'Sweet ruby-red winter oranges harvested from orchards minutes north of Taxila.', approxPricePkr: 300, image: GENERATED_PHOTOS.foodSweets },
      { name: 'Chana Masala & Lassi', description: 'Hearty spiced chickpea curry paired with chilled sweet yogurt lassi.', approxPricePkr: 450, image: GENERATED_PHOTOS.cuisine },
    ],
    itinerary: [
      { dayNo: 1, title: 'Taxila Museum, Sirkap & Dharmarajika', plan: 'Morning visit to Taxila Museum, followed by Sirkap Indo-Greek ruins and sunset at Dharmarajika Stupa.' },
      { dayNo: 2, title: 'Jaulian Monastery & Khanpur Lake', plan: 'Climb to Jaulian and Mohra Moradu hilltop ruins, then unwind beside emerald Khanpur Dam before returning.' },
    ],
    budgets: { Economy: [3600, 1800, 1200, 800], Standard: [8200, 3500, 2200, 1200], Luxury: [18000, 6800, 3800, 1800] },
    hotels: [
      { name: 'Khanpur Lakefront Resort', pricePerNight: 14000, rating: 4.5, tier: 'Luxury', image: GENERATED_PHOTOS.hotelCottage },
      { name: 'Taxila Heritage Rest House', pricePerNight: 6500, rating: 4.3, tier: 'Standard', image: GENERATED_PHOTOS.hotelHeritage },
      { name: 'GT Road Traveler Inn', pricePerNight: 3500, rating: 4.0, tier: 'Economy', image: GENERATED_PHOTOS.hotelHostel },
    ],
    transports: [
      { type: 'Bus', route: 'Islamabad (ISB) → Taxila GT Road (45m)', approxFare: 500 },
      { type: 'Train', route: 'Taxila Cantonment Junction Railway', approxFare: 900 },
    ],
    galleryCaptions: ['Dharmarajika Stupa stone dome', 'Jaulian Monastery hilltop cells', 'Taxila Museum Gandhara sculptures', 'Sirkap Greek-grid foundation walls', 'Mohra Moradu meditation niches'],
  },
  {
    slug: 'multan',
    name: 'Multan',
    nameUr: 'ملتان',
    region: 'Central',
    description:
      'The City of Saints along the Chenab River, glowing with cobalt Kashigari blue pottery domes at the Shrine of Shah Rukn-e-Alam, historic Multan Fort mound, Hussain Agahi bazaars, and prized Chaunsa mangoes.',
    descriptionUr: 'ملتان اولیائے کرام کا شہر ہے جو شاہ رکن عالم کے مزار، نیلے ظروف اور آموں کے لیے مشہور ہے۔',
    bestSeason: 'November – March (Mango harvest June–July)',
    recommendedDays: 3,
    coverImage: GENERATED_PHOTOS.multan,
    nearestAirportIata: 'MUX',
    lat: 30.1575,
    lng: 71.5249,
    weatherSummary: 'Warm golden sun, dry desert air',
    weatherTempC: 28,
    safetyTips: 'Stay hydrated in warmer months; visit Qasim Bagh Fort around sunset for dramatic lighting across the city skyline.',
    emergencyNumbers: 'Police: 15 · Punjab Rescue: 1122 · Multan Heritage Desk: +92 61 920 0411',
    thingsToDo: ['Admire Shrine of Shah Rukn-e-Alam', 'Watch artisans hand-paint blue pottery', 'Walk Haram Gate & Hussain Agahi spice market', 'Taste original Multani Sohan Halwa', 'Sunset over Chenab bridge'],
    isNew: true,
    places: [
      { name: 'Shrine of Shah Rukn-e-Alam', description: '14th-century octagonal terracotta mausoleum crowned by glazed turquoise and cobalt tiles.', category: 'Sufi Heritage', image: GENERATED_PHOTOS.multan },
      { name: 'Multan Fort & Qasim Bagh', description: 'Ancient citadel plateau housing the shrines of Bahauddin Zakariya and Prahladpuri remains.', category: 'Fort', image: GENERATED_PHOTOS.lahoreFort },
      { name: 'Institute of Blue Pottery & Haram Gate', description: 'Centuries-old kilns crafting Multani Kashigari ceramics, camel-skin lamps, and silk khaddar.', category: 'Craft', image: GENERATED_PHOTOS.mohattaPalace },
    ],
    foods: [
      { name: 'Multani Sohan Halwa', description: 'Rich caramelized sprouted-wheat fudge studded with pistachios and almonds.', approxPricePkr: 950, image: GENERATED_PHOTOS.foodSweets },
      { name: 'Dampukht & Mutton Chops', description: 'Clay-pot sealed slow-steamed mutton infused with whole black cardamom.', approxPricePkr: 1500, image: GENERATED_PHOTOS.foodKarahiNihari },
      { name: 'Fresh Chaunsa Mango Shake', description: 'Thick golden summer nectar from Multan’s famous riverside orchards.', approxPricePkr: 350, image: GENERATED_PHOTOS.cuisine },
    ],
    itinerary: [
      { dayNo: 1, title: 'Multan Fort & Sufi Shrines', plan: 'Arrive at MUX; tour Shah Rukn-e-Alam and Bahauddin Zakariya shrines atop Qasim Bagh at golden hour.' },
      { dayNo: 2, title: 'Blue Pottery Kilns & Walled Gates', plan: 'Watch master Kashigari painters, browse Haram Gate & Hussain Agahi spices, and sample fresh Sohan Halwa.' },
      { dayNo: 3, title: 'Tomb of Bibi Jawindi Day Trip or Chenab', plan: 'Excursion south toward Uch Sharif or relaxing morning along Chenab orchards before flight.' },
    ],
    budgets: { Economy: [3800, 1800, 1300, 500], Standard: [9200, 3600, 2400, 900], Luxury: [21500, 7500, 4500, 1400] },
    hotels: [
      { name: 'Ramada by Wyndham Multan', pricePerNight: 22500, rating: 4.7, tier: 'Luxury', image: GENERATED_PHOTOS.hotelCityLuxury },
      { name: 'Avari Xpress Multan', pricePerNight: 11500, rating: 4.5, tier: 'Standard', image: GENERATED_PHOTOS.hotelHeritage },
      { name: 'Sindbad Hotel Nishtar Road', pricePerNight: 4800, rating: 4.1, tier: 'Economy', image: GENERATED_PHOTOS.hotelHostel },
    ],
    transports: [
      { type: 'Flight', route: 'Karachi (KHI) / Islamabad (ISB) → Multan (MUX)', approxFare: 20500 },
      { type: 'Train', route: 'Zakariya Express / Green Line Lahore → Multan', approxFare: 3200 },
      { type: 'Bus', route: 'M-5 / M-4 Motorway Daewoo Express', approxFare: 2100 },
    ],
    galleryCaptions: ['Shah Rukn-e-Alam octagonal dome', 'Hand-painted cobalt Multani blue pottery', 'Haram Gate heritage bazaar', 'Bahauddin Zakariya terracotta facade', 'Golden mango orchards near Chenab'],
  },
  {
    slug: 'karachi',
    name: 'Karachi',
    nameUr: 'کراچی',
    region: 'South',
    description:
      'Pakistan’s dynamic coastal metropolis on the Arabian Sea, combining white-marble Mazar-e-Quaid, sandstone Victorian Frere Hall, Mohatta Palace Museum, Clifton shoreline, and legendary late-night Burns Road cuisine.',
    descriptionUr: 'کراچی بحیرہ عرب کے کنارے مزار قائد، فریئر ہال، مہٹہ پیلس اور کلفٹن ساحل کے لیے مشہور ہے۔',
    bestSeason: 'November – March',
    recommendedDays: 3,
    coverImage: GENERATED_PHOTOS.karachi,
    nearestAirportIata: 'KHI',
    lat: 24.8607,
    lng: 67.0011,
    weatherSummary: 'Breezy Arabian Sea sunshine',
    weatherTempC: 29,
    safetyTips: 'Use reputable ride-hailing apps and plan coastal trips around tide schedules; French Beach requires prior booking.',
    emergencyNumbers: 'Police: 15 · Aman / Sindh Rescue: 1122 · CPLC: 1102',
    thingsToDo: ['Pay respects at Mazar-e-Quaid', 'Admire Sadequain murals at Frere Hall', 'Visit Mohatta Palace Museum', 'Sunset camel ride at Clifton & Hawke’s Bay', 'Food walk on Burns Road & Boat Basin'],
    isNew: false,
    places: [
      { name: 'Mazar-e-Quaid', description: 'Monumental white marble mausoleum of Muhammad Ali Jinnah surrounded by terraced pools.', category: 'National Monument', image: GENERATED_PHOTOS.karachi },
      { name: 'Mohatta Palace & Frere Hall', description: '1927 pink Jodhpur sandstone palace museum and 1865 Venetian-Gothic library hall.', category: 'Architecture', image: GENERATED_PHOTOS.mohattaPalace },
      { name: 'Clifton Beach & Churna Island', description: 'Arabian Sea promenade and clear-water snorkeling reef west of Karachi harbor.', category: 'Coast', image: GENERATED_PHOTOS.cliftonCoast },
    ],
    foods: [
      { name: 'Burns Road Bun Kabab & Biryani', description: 'Saffron-layered Sindhi biryani and spiced lentil-egg bun kababs.', approxPricePkr: 750, image: GENERATED_PHOTOS.foodBiryaniPulao },
      { name: 'Do Darya Grilled Red Snapper', description: 'Whole Arabian Sea fish grilled over sea breeze decks.', approxPricePkr: 2400, image: GENERATED_PHOTOS.foodTrout },
      { name: 'Rabri & Katakat', description: 'Thickened sweet saffron milk and sizzling street-side griddle specials.', approxPricePkr: 650, image: GENERATED_PHOTOS.foodSweets },
    ],
    itinerary: [
      { dayNo: 1, title: 'Mazar-e-Quaid, Frere Hall & Burns Road', plan: 'Arrive at KHI; visit Mazar-e-Quaid, Empress Market facade, Frere Hall gardens, and Burns Road dinner.' },
      { dayNo: 2, title: 'Mohatta Palace & Arabian Sea Sunset', plan: 'Tour Mohatta Palace exhibitions, relax at Clifton promenade, and enjoy fresh seafood overlooking waves.' },
      { dayNo: 3, title: 'Churna Island / Makli Day Excursion', plan: 'Choose between snorkeling at Churna Island or driving east to Thatta’s Shah Jahan Mosque & Makli Necropolis.' },
    ],
    budgets: { Economy: [4800, 2200, 1600, 800], Standard: [13500, 4800, 3400, 1500], Luxury: [36000, 10000, 6800, 2500] },
    hotels: [
      { name: 'Mövenpick Hotel Karachi', pricePerNight: 35000, rating: 4.8, tier: 'Luxury', image: GENERATED_PHOTOS.hotelCityLuxury },
      { name: 'Avari Towers Karachi', pricePerNight: 24000, rating: 4.7, tier: 'Standard', image: GENERATED_PHOTOS.hotelHeritage },
      { name: 'Hotel Mehran Shahrah-e-Faisal', pricePerNight: 7500, rating: 4.2, tier: 'Economy', image: GENERATED_PHOTOS.hotelHostel },
    ],
    transports: [
      { type: 'Flight', route: 'Hub Jinnah International (KHI) — All Domestic & Int’l Links', approxFare: 21500 },
      { type: 'Train', route: 'Green Line / Tezgam Express from Lahore', approxFare: 5800 },
      { type: 'Bus', route: 'Faisal Movers Super Highway Coach', approxFare: 4200 },
    ],
    galleryCaptions: ['Mazar-e-Quaid white marble dome', 'Frere Hall Venetian arches & gardens', 'Mohatta Palace pink sandstone turrets', 'Clifton Arabian Sea twilight', 'Do Darya waterfront dining deck'],
  },
  {
    slug: 'gwadar',
    name: 'Gwadar',
    nameUr: 'گوادر',
    region: 'South',
    description:
      'Dramatic Arabian Sea port city famed for the Hammerhead peninsula of Koh-e-Batil, crescent Padi Zirr and Demi Zirr bays, scenic Makran Coastal Highway, and pristine Kund Malir beaches.',
    descriptionUr: 'گوادر ہیمر ہیڈ، کوہ باطل، پدی زر ساحل اور مکران کوسٹل ہائی وے کے خوبصورت نظاروں کا مرکز ہے۔',
    bestSeason: 'November – March',
    recommendedDays: 3,
    coverImage: GENERATED_PHOTOS.gwadar,
    nearestAirportIata: 'GWD',
    lat: 25.1264,
    lng: 62.3225,
    weatherSummary: 'Sunny coastal breeze over clear sea',
    weatherTempC: 27,
    safetyTips: 'Carry original passport/CNIC for Makran Coastal Highway checkpoints; fuel stations are spaced along the coastal route.',
    emergencyNumbers: 'Police: 15 · Balochistan Rescue: 1122 · Coast Guard Info: 1122',
    thingsToDo: ['Sunset from Koh-e-Batil Hammerhead cliff', 'Drive along Marine Drive & Padi Zirr', 'Watch wooden boatbuilders at Demi Zirr', 'Stop at Hingol Princess of Hope en route', 'Visit Gwadar Cricket Stadium'],
    isNew: false,
    places: [
      { name: 'Koh-e-Batil & Hammerhead Peninsula', description: 'Towering flat-topped sea cliff offering 360-degree vistas of both crescent bays.', category: 'Viewpoint', image: GENERATED_PHOTOS.gwadar },
      { name: 'Padi Zirr Beach & Marine Drive', description: 'Sweeping golden shoreline lined with coastal palms and calm emerald swells.', category: 'Beach', image: GENERATED_PHOTOS.cliftonCoast },
      { name: 'Hingol Park & Princess of Hope (En Route)', description: 'Sculpted mud-cliff formations along the Makran Coastal Highway between Karachi and Gwadar.', category: 'Natural Wonder', image: GENERATED_PHOTOS.quettaUrak },
    ],
    foods: [
      { name: 'Balochi Sajji & Grilled Lobster', description: 'Whole charcoal-roasted coastal catch and spiced Balochi rice.', approxPricePkr: 2200, image: GENERATED_PHOTOS.foodTrout },
      { name: 'Makrani Fish Curry & Dates', description: 'Tangy tamarind sea-bass curry paired with sweet Panjgur dates.', approxPricePkr: 1300, image: GENERATED_PHOTOS.cuisine },
      { name: 'Sulaimani Black Tea', description: 'Light aromatic spiced tea served by harbor boatyards.', approxPricePkr: 180, image: GENERATED_PHOTOS.foodChaiPakora },
    ],
    itinerary: [
      { dayNo: 1, title: 'Flight to Gwadar & Koh-e-Batil Sunset', plan: 'Fly from Karachi to GWD (or drive Makran Highway); ascend Koh-e-Batil for Hammerhead sunset photography.' },
      { dayNo: 2, title: 'Padi Zirr, Boatyards & Cricket Stadium', plan: 'Morning boatyard tour at Demi Zirr, lunch overlooking Padi Zirr bay, and visit scenic Gwadar Stadium.' },
      { dayNo: 3, title: 'Jiwani Coast or Makran Highway Return', plan: 'Optional morning drive west toward Jiwani mangrove cliffs before returning flight to Karachi.' },
    ],
    budgets: { Economy: [5500, 3500, 1700, 500], Standard: [14000, 6800, 3000, 1000], Luxury: [29000, 12500, 5500, 1500] },
    hotels: [
      { name: 'Zaver Pearl Continental Gwadar', pricePerNight: 31000, rating: 4.8, tier: 'Luxury', image: GENERATED_PHOTOS.hotelCityLuxury },
      { name: 'Sadaf Resort Marine Drive', pricePerNight: 12500, rating: 4.4, tier: 'Standard', image: GENERATED_PHOTOS.hotelCottage },
      { name: 'Makran Harbor Inn', pricePerNight: 5500, rating: 4.1, tier: 'Economy', image: GENERATED_PHOTOS.hotelHostel },
    ],
    transports: [
      { type: 'Flight', route: 'Karachi (KHI) → Gwadar (GWD) Direct (1h 15m)', approxFare: 23000 },
      { type: 'Bus', route: 'Makran Coastal Highway Coach Karachi → Gwadar (9h)', approxFare: 3800 },
    ],
    galleryCaptions: ['Koh-e-Batil aerial Hammerhead peninsula', 'Padi Zirr crescent turquoise bay', 'Gwadar Marine Drive twilight', 'Demi Zirr wooden fishing dhow builders', 'Makran Coastal Highway desert cliffs'],
  },
  {
    slug: 'quetta',
    name: 'Quetta',
    nameUr: 'کوئٹہ',
    region: 'West',
    description:
      'High-altitude orchard valley of Balochistan ringed by Chiltan and Murdar mountains, featuring emerald Hanna Lake, Urak apple orchards, Hazarganji-Chiltan National Park, and vibrant Kandahari Bazaar.',
    descriptionUr: 'کوئٹہ ہنہ جھیل، اوڑک ویلی، ہزارگنجی چلتن پارک اور روایتی بلوچی سجی کے لیے مشہور ہے۔',
    bestSeason: 'April – October',
    recommendedDays: 3,
    coverImage: GENERATED_PHOTOS.quetta,
    nearestAirportIata: 'UET',
    lat: 30.1798,
    lng: 66.975,
    weatherSummary: 'Crisp mountain air, bright plateau sun',
    weatherTempC: 20,
    safetyTips: 'Carry passport/CNIC for provincial entry checkpoints; bring warm layers for chilly nights even in spring and autumn.',
    emergencyNumbers: 'Police: 15 · Balochistan Rescue: 1122 · Quetta Tourist Info: +92 81 920 2231',
    thingsToDo: ['Boating at Hanna Lake', 'Stroll Urak Valley fruit orchards', 'Wildlife trail in Hazarganji Chiltan Park', 'Shop Balochi embroidery & carpets in Bazaar', 'Dine on authentic Quetta Rosh & Sajji'],
    isNew: true,
    places: [
      { name: 'Hanna Lake & Urak Valley', description: 'Emerald mountain reservoir framed by pine slopes leading up to apple and cherry orchards.', category: 'Lake & Valley', image: GENERATED_PHOTOS.quetta },
      { name: 'Hazarganji Chiltan National Park', description: 'Protected rocky sanctuary preserving endangered Chiltan wild goats and pistachio scrub.', category: 'National Park', image: GENERATED_PHOTOS.quettaUrak },
      { name: 'Kandahari Bazaar & Quetta Museum', description: 'Bustling heritage market renowned for Balochi mirror-work, dry fruits, and Afghan rugs.', category: 'Culture', image: GENERATED_PHOTOS.sarfarangaDesert },
    ],
    foods: [
      { name: 'Quetta Balochi Sajji & Landhi', description: 'Whole marinated lamb roasted slowly around desert firewood skewers with rice.', approxPricePkr: 1900, image: GENERATED_PHOTOS.cuisine },
      { name: 'Dampukht & Kabuli Pulao', description: 'Tender lamb slow-braised in its own juices with garlic cloves and potatoes.', approxPricePkr: 1500, image: GENERATED_PHOTOS.foodBiryaniPulao },
      { name: 'Fresh Quetta Pomegranate & Dry Fruits', description: 'Ruby Kandahari pomegranates, chilgoza pine nuts, and pistachio sweets.', approxPricePkr: 600, image: GENERATED_PHOTOS.foodChaiPakora },
    ],
    itinerary: [
      { dayNo: 1, title: 'Arrival at UET & Hanna Lake', plan: 'Fly into Quetta International; check in and head straight to Hanna Lake and Urak orchards for sunset.' },
      { dayNo: 2, title: 'Hazarganji Park & Kandahari Bazaar', plan: 'Morning nature walk in Hazarganji Chiltan Park, afternoon museum visit and Balochi handicraft shopping.' },
      { dayNo: 3, title: 'Ziarat Juniper Forest Day Trip', plan: 'Optional morning drive to Ziarat’s ancient juniper forest and Quaid-e-Azam Residency before return.' },
    ],
    budgets: { Economy: [4200, 2200, 1500, 600], Standard: [10500, 4600, 2800, 1100], Luxury: [24000, 9000, 5000, 1600] },
    hotels: [
      { name: 'Quetta Serena Hotel', pricePerNight: 26500, rating: 4.8, tier: 'Luxury', image: GENERATED_PHOTOS.hotelHeritage },
      { name: 'Bloom Star Hotel & Gardens', pricePerNight: 9500, rating: 4.3, tier: 'Standard', image: GENERATED_PHOTOS.hotelCityLuxury },
      { name: 'Lourdes Hotel Quetta', pricePerNight: 4800, rating: 4.1, tier: 'Economy', image: GENERATED_PHOTOS.hotelHostel },
    ],
    transports: [
      { type: 'Flight', route: 'Karachi (KHI) / Islamabad (ISB) → Quetta (UET)', approxFare: 22000 },
      { type: 'Train', route: 'Jaffar Express / Bolan Mail', approxFare: 4200 },
      { type: 'Bus', route: 'Al-Makkah / Sada Bahar Executive Coach', approxFare: 3400 },
    ],
    galleryCaptions: ['Hanna Lake turquoise waters & pine shore', 'Urak Valley stone gorge orchards', 'Hazarganji Chiltan mountain ridge', 'Kandahari Bazaar Balochi crafts', 'Quetta Serena traditional courtyard'],
  },
];

const CITY_GALLERY_PHOTOS: Record<string, string[]> = {
  hunza: [
    GENERATED_PHOTOS.baltitFort,
    GENERATED_PHOTOS.deosai,
    GENERATED_PHOTOS.orchardsGardens,
    GENERATED_PHOTOS.hotelHeritage,
    GENERATED_PHOTOS.fairyMeadows,
  ],
  skardu: [
    GENERATED_PHOTOS.sarfarangaDesert,
    GENERATED_PHOTOS.deosai,
    GENERATED_PHOTOS.hotelHeritage,
    GENERATED_PHOTOS.hunza,
    GENERATED_PHOTOS.hotelCottage,
  ],
  swat: [
    GENERATED_PHOTOS.kalamMahodandBoats,
    GENERATED_PHOTOS.kalamRiverValley,
    GENERATED_PHOTOS.kalamTwilight,
    GENERATED_PHOTOS.kalamSnowForest2,
    GENERATED_PHOTOS.kalamSnowValley,
  ],
  'naran-kaghan': [
    GENERATED_PHOTOS.fairyMeadows,
    GENERATED_PHOTOS.deosai,
    GENERATED_PHOTOS.hunza,
    GENERATED_PHOTOS.abbottabad,
    GENERATED_PHOTOS.swat,
  ],
  'fairy-meadows': [
    GENERATED_PHOTOS.hotelCottage,
    GENERATED_PHOTOS.abbottabad,
    GENERATED_PHOTOS.naran,
    GENERATED_PHOTOS.mansehra,
    GENERATED_PHOTOS.deosai,
  ],
  murree: [
    GENERATED_PHOTOS.abbottabad,
    GENERATED_PHOTOS.hotelCottage,
    GENERATED_PHOTOS.mansehra,
    GENERATED_PHOTOS.swat,
    GENERATED_PHOTOS.orchardsGardens,
  ],
  abbottabad: [
    GENERATED_PHOTOS.murree,
    GENERATED_PHOTOS.islamabad,
    GENERATED_PHOTOS.mansehra,
    GENERATED_PHOTOS.peshawar,
    GENERATED_PHOTOS.orchardsGardens,
  ],
  mansehra: [
    GENERATED_PHOTOS.taxila,
    GENERATED_PHOTOS.abbottabad,
    GENERATED_PHOTOS.swat,
    GENERATED_PHOTOS.orchardsGardens,
    GENERATED_PHOTOS.hotelCottage,
  ],
  peshawar: [
    GENERATED_PHOTOS.lahoreFort,
    GENERATED_PHOTOS.foodChaiPakora,
    GENERATED_PHOTOS.taxila,
    GENERATED_PHOTOS.hotelHeritage,
    GENERATED_PHOTOS.baltitFort,
  ],
  lahore: [
    GENERATED_PHOTOS.hotelCityLuxury,
    GENERATED_PHOTOS.lahoreFort,
    GENERATED_PHOTOS.multan,
    GENERATED_PHOTOS.peshawar,
    GENERATED_PHOTOS.orchardsGardens,
  ],
  islamabad: [
    GENERATED_PHOTOS.hotelCityLuxury,
    GENERATED_PHOTOS.abbottabad,
    GENERATED_PHOTOS.pakistanMonument,
    GENERATED_PHOTOS.orchardsGardens,
    GENERATED_PHOTOS.murree,
  ],
  taxila: [
    GENERATED_PHOTOS.baltitFort,
    GENERATED_PHOTOS.peshawar,
    GENERATED_PHOTOS.lahoreFort,
    GENERATED_PHOTOS.quettaUrak,
    GENERATED_PHOTOS.orchardsGardens,
  ],
  multan: [
    GENERATED_PHOTOS.lahoreFort,
    GENERATED_PHOTOS.mohattaPalace,
    GENERATED_PHOTOS.peshawar,
    GENERATED_PHOTOS.hotelCityLuxury,
    GENERATED_PHOTOS.orchardsGardens,
  ],
  karachi: [
    GENERATED_PHOTOS.pakistanMonument,
    GENERATED_PHOTOS.hotelCityLuxury,
    GENERATED_PHOTOS.mohattaPalace,
    GENERATED_PHOTOS.cliftonCoast,
    GENERATED_PHOTOS.gwadar,
  ],
  gwadar: [
    GENERATED_PHOTOS.sarfarangaDesert,
    GENERATED_PHOTOS.cliftonCoast,
    GENERATED_PHOTOS.hotelCityLuxury,
    GENERATED_PHOTOS.karachi,
    GENERATED_PHOTOS.quettaUrak,
  ],
  quetta: [
    GENERATED_PHOTOS.quettaUrak,
    GENERATED_PHOTOS.sarfarangaDesert,
    GENERATED_PHOTOS.orchardsGardens,
    GENERATED_PHOTOS.hotelHeritage,
    GENERATED_PHOTOS.hotelCityLuxury,
  ],
};

const LEGACY_PINTEREST_UPLOAD_RE = /^\/uploads\/cities\/[^/]+\/img-17971(?:0\d|5[0-5])/;

function shouldPreserveCustomUpload(imagePath: string | null | undefined): boolean {
  if (!imagePath) return false;
  return imagePath.startsWith('/uploads/') && !LEGACY_PINTEREST_UPLOAD_RE.test(imagePath);
}

async function syncSeededCityPhotos(): Promise<void> {
  // Remove extra gallery items (>6) created by legacy Pinterest uploads so every city returns to the 6-photo template
  await db
    .delete(cityImages)
    .where(
      and(
        gt(cityImages.sortOrder, 6),
        or(
          like(cityImages.imagePath, '/uploads/cities/%/img-179710%'),
          like(cityImages.imagePath, '/uploads/cities/%/img-179715%'),
        ),
      ),
    );

  // Remove Murree's extra uploaded photos (restore 6-photo template without blocking future uploads)
  const [murreeRow] = await db.select().from(cities).where(eq(cities.slug, 'murree')).limit(1);
  if (murreeRow) {
    await db
      .delete(cityImages)
      .where(
        and(
          eq(cityImages.cityId, murreeRow.id),
          gt(cityImages.sortOrder, 6),
          like(cityImages.imagePath, '/uploads/cities/murree/img-17971775%'),
        ),
      );
  }

  // Clean up any orphaned /uploads/ gallery rows whose files no longer exist on disk
  const uploadedGalleryRows = await db
    .select()
    .from(cityImages)
    .where(like(cityImages.imagePath, '/uploads/%'));
  for (const row of uploadedGalleryRows) {
    const fileOnDisk = path.resolve(process.cwd(), 'public', row.imagePath.replace(/^\/+/, ''));
    if (!fs.existsSync(fileOnDisk)) {
      await db.delete(cityImages).where(eq(cityImages.id, row.id));
    }
  }

  const existingCities = await db.select().from(cities);
  const cityBySlug = new Map(existingCities.map((c) => [c.slug, c]));

  for (const c of CITIES_SEED) {
    const row = cityBySlug.get(c.slug);
    if (!row) continue;

    const theme = c.region.toLowerCase() as 'north' | 'central' | 'south' | 'west';

    if (!shouldPreserveCustomUpload(row.coverImage) && row.coverImage !== c.coverImage) {
      await db.update(cities).set({ coverImage: c.coverImage }).where(eq(cities.id, row.id));
    }

    const existingCityImgs = await db.select().from(cityImages).where(eq(cityImages.cityId, row.id));
    const coverImgRow = existingCityImgs.find((img) => img.isCover || img.sortOrder === 1);
    if (coverImgRow && !shouldPreserveCustomUpload(coverImgRow.imagePath) && coverImgRow.imagePath !== c.coverImage) {
      await db.update(cityImages).set({ imagePath: c.coverImage }).where(eq(cityImages.id, coverImgRow.id));
    }

    // Sync all 5 gallery slots (sortOrder 2..6) with distinct nature & heritage photography
    const galleryPhotos = CITY_GALLERY_PHOTOS[c.slug] ?? [];
    for (let idx = 0; idx < c.galleryCaptions.length; idx++) {
      const cap = c.galleryCaptions[idx];
      const targetGalleryImage =
        galleryPhotos[idx] ?? artworkUrl(theme, `${c.slug}-g-${idx + 1}`, cap);
      const slotRow = existingCityImgs.find((img) => img.sortOrder === idx + 2);
      if (slotRow && !shouldPreserveCustomUpload(slotRow.imagePath)) {
        await db
          .update(cityImages)
          .set({
            imagePath: targetGalleryImage,
            caption: cap,
            altText: `${c.name} — ${cap}`,
          })
          .where(eq(cityImages.id, slotRow.id));
      }
    }

    const existingPlaces = await db.select().from(places).where(eq(places.cityId, row.id));
    for (let idx = 0; idx < c.places.length; idx++) {
      const p = c.places[idx];
      const targetPlaceImage = p.image ?? artworkUrl('place', `${c.slug}-place-${idx + 1}`, p.name);
      const placeRow = existingPlaces.find((item) => item.name === p.name);
      if (placeRow && !shouldPreserveCustomUpload(placeRow.image) && placeRow.image !== targetPlaceImage) {
        await db.update(places).set({ image: targetPlaceImage }).where(eq(places.id, placeRow.id));
      }
    }

    const existingFoods = await db.select().from(foodItems).where(eq(foodItems.cityId, row.id));
    for (let idx = 0; idx < c.foods.length; idx++) {
      const f = c.foods[idx];
      const targetFoodImage = f.image ?? artworkUrl('food', `${c.slug}-food-${idx + 1}`, f.name);
      const foodRow = existingFoods.find((item) => item.name === f.name);
      if (foodRow && !shouldPreserveCustomUpload(foodRow.image) && foodRow.image !== targetFoodImage) {
        await db.update(foodItems).set({ image: targetFoodImage }).where(eq(foodItems.id, foodRow.id));
      }
    }

    const existingHotels = await db.select().from(hotels).where(eq(hotels.cityId, row.id));
    for (let idx = 0; idx < c.hotels.length; idx++) {
      const h = c.hotels[idx];
      const targetHotelImage = h.image ?? artworkUrl('hotel', `${c.slug}-hotel-${idx + 1}`, h.name);
      const hotelRow = existingHotels.find((item) => item.name === h.name);
      if (hotelRow && !shouldPreserveCustomUpload(hotelRow.image) && hotelRow.image !== targetHotelImage) {
        await db.update(hotels).set({ image: targetHotelImage }).where(eq(hotels.id, hotelRow.id));
      }
    }
  }
}

async function ensureExtraGuidesSeeded(): Promise<void> {
  const existing = await db
    .select()
    .from(users)
    .where(or(eq(users.uid, 'guide-amman-ejaz'), eq(users.uid, 'guide-salman-mehmood')))
    .limit(1);

  if (existing.length > 0) {
    if (existing[0].uid === 'guide-amman-ejaz' || existing[0].name !== 'Salman Mehmood') {
      await db
        .update(users)
        .set({
          uid: 'guide-salman-mehmood',
          name: 'Salman Mehmood',
          email: 'salman.mehmood@safarpakistan.pk',
          phone: '+92 315 5408821',
          bio: 'Verified tour guide specializing in Islamabad, Murree, Naran-Kaghan, Hunza & Skardu private and group expeditions.',
        })
        .where(eq(users.id, existing[0].id));
    }

    const existingGuide = await db.select().from(guides).where(eq(guides.userId, existing[0].id)).limit(1);
    if (existingGuide.length === 0) {
      await db.insert(guides).values({
        userId: existing[0].id,
        experienceYears: 6,
        languages: 'English, Urdu, Punjabi',
        citiesCovered: 'Islamabad, Murree, Hunza, Skardu, Naran-Kaghan',
        feePerDay: 7200,
        rating: 4.9,
        approved: true,
        available: true,
        bio: 'Dedicated northern & capital expedition guide organizing scenic road trips, photography stops, and seamless mountain hotel logistics.',
      });
    }
    return;
  }

  const [salmanUser] = await db
    .insert(users)
    .values({
      uid: 'guide-salman-mehmood',
      name: 'Salman Mehmood',
      email: 'salman.mehmood@safarpakistan.pk',
      role: 'guide',
      phone: '+92 315 5408821',
      travelerType: 'Pakistani',
      country: 'Pakistan',
      bio: 'Verified tour guide specializing in Islamabad, Murree, Naran-Kaghan, Hunza & Skardu private and group expeditions.',
      onboardingCompleted: true,
    })
    .returning();

  await db.insert(guides).values({
    userId: salmanUser.id,
    experienceYears: 6,
    languages: 'English, Urdu, Punjabi',
    citiesCovered: 'Islamabad, Murree, Hunza, Skardu, Naran-Kaghan',
    feePerDay: 7200,
    rating: 4.9,
    approved: true,
    available: true,
    bio: 'Dedicated northern & capital expedition guide organizing scenic road trips, photography stops, and seamless mountain hotel logistics.',
  });
}

export async function ensureSeeded(): Promise<void> {
  const existingCities = await db.select({ value: count() }).from(cities);
  if ((existingCities[0]?.value ?? 0) > 0) {
    await syncSeededCityPhotos();
    await ensureExtraGuidesSeeded();
    return;
  }

  console.log('Seeding Pakistan Travel Website database (16 cities, 13 airports, 24 flights, 35 countries, guides, reviews)...');

  // 1. Countries
  await db.insert(countries).values(SEED_COUNTRIES).onConflictDoNothing();

  // 2. Airports
  const insertedAirports = await db.insert(airports).values(SEED_AIRPORTS).returning();
  const airportByIata = new Map(insertedAirports.map((a) => [a.iataCode, a]));

  // 3. Cities + nested content
  const cityBySlug = new Map<string, number>();

  for (const c of CITIES_SEED) {
    const nearestAirport = airportByIata.get(c.nearestAirportIata);
    const [insertedCity] = await db
      .insert(cities)
      .values({
        slug: c.slug,
        name: c.name,
        nameUr: c.nameUr,
        region: c.region,
        description: c.description,
        descriptionUr: c.descriptionUr,
        bestSeason: c.bestSeason,
        recommendedDays: c.recommendedDays,
        coverImage: c.coverImage,
        nearestAirportId: nearestAirport?.id ?? null,
        lat: c.lat,
        lng: c.lng,
        weatherSummary: c.weatherSummary,
        weatherTempC: c.weatherTempC,
        safetyTips: c.safetyTips,
        emergencyNumbers: c.emergencyNumbers,
        thingsToDo: c.thingsToDo,
        isNew: c.isNew,
      })
      .returning();

    cityBySlug.set(c.slug, insertedCity.id);

    const theme = c.region.toLowerCase() as 'north' | 'central' | 'south' | 'west';

    // City images: 1 cover + 5 gallery (total 6)
    const galleryRows = [
      {
        cityId: insertedCity.id,
        imagePath: c.coverImage,
        caption: `${c.name} Signature Panorama`,
        altText: `${c.name} cover scenic view in Pakistan`,
        isCover: true,
        sortOrder: 1,
        credit: 'SafarPakistan Photography Archive',
      },
      ...c.galleryCaptions.map((cap, idx) => ({
        cityId: insertedCity.id,
        imagePath:
          CITY_GALLERY_PHOTOS[c.slug]?.[idx] ?? artworkUrl(theme, `${c.slug}-g-${idx + 1}`, cap),
        caption: cap,
        altText: `${c.name} — ${cap}`,
        isCover: false,
        sortOrder: idx + 2,
        credit: idx % 2 === 0 ? 'Photo by Tariq Mehmood · CC-BY' : 'Photo by Amina Raza · Editorial',
      })),
    ];
    await db.insert(cityImages).values(galleryRows);

    // Places
    await db.insert(places).values(
      c.places.map((p, idx) => ({
        cityId: insertedCity.id,
        name: p.name,
        description: p.description,
        category: p.category,
        image: p.image ?? artworkUrl('place', `${c.slug}-place-${idx + 1}`, p.name),
      })),
    );

    // Food items
    await db.insert(foodItems).values(
      c.foods.map((f, idx) => ({
        cityId: insertedCity.id,
        name: f.name,
        description: f.description,
        approxPricePkr: f.approxPricePkr,
        image: f.image ?? artworkUrl('food', `${c.slug}-food-${idx + 1}`, f.name),
      })),
    );

    // Itinerary
    await db.insert(itinerary).values(
      c.itinerary.map((it) => ({
        cityId: insertedCity.id,
        dayNo: it.dayNo,
        title: it.title,
        plan: it.plan,
      })),
    );

    // Budgets
    await db.insert(budgetPlans).values(
      (['Economy', 'Standard', 'Luxury'] as const).map((level) => {
        const [hotelCost, transportCost, foodCost, ticketCost] = c.budgets[level];
        return {
          cityId: insertedCity.id,
          level,
          hotelCost,
          transportCost,
          foodCost,
          ticketCost,
        };
      }),
    );

    // Hotels
    await db.insert(hotels).values(
      c.hotels.map((h, idx) => ({
        cityId: insertedCity.id,
        name: h.name,
        pricePerNight: h.pricePerNight,
        rating: h.rating,
        tier: h.tier,
        image: h.image ?? artworkUrl('hotel', `${c.slug}-hotel-${idx + 1}`, h.name),
      })),
    );

    // Transport options
    await db.insert(transportOptions).values(
      c.transports.map((t) => ({
        cityId: insertedCity.id,
        type: t.type,
        route: t.route,
        approxFare: t.approxFare,
      })),
    );
  }

  // 4. Flights (24 sample flights covering domestic + international arrivals + mountain routes)
  const ap = (code: string) => airportByIata.get(code)!.id;
  await db.insert(flights).values([
    { fromAirportId: ap('ISB'), toAirportId: ap('KDU'), airline: 'Pakistan International Airlines', flightNo: 'PK-451', departureTime: '08:30', arrivalTime: '09:35', duration: '1h 05m', stops: 'Direct', flightClass: 'Economy', fare: 24500, baggageNote: '20kg checked + 7kg cabin', isInternational: false, isSample: true },
    { fromAirportId: ap('KDU'), toAirportId: ap('ISB'), airline: 'Pakistan International Airlines', flightNo: 'PK-452', departureTime: '10:25', arrivalTime: '11:30', duration: '1h 05m', stops: 'Direct', flightClass: 'Economy', fare: 24500, baggageNote: '20kg checked + 7kg cabin', isInternational: false, isSample: true },
    { fromAirportId: ap('ISB'), toAirportId: ap('KDU'), airline: 'Airblue', flightNo: 'PA-251', departureTime: '09:15', arrivalTime: '10:20', duration: '1h 05m', stops: 'Direct', flightClass: 'Business', fare: 36500, baggageNote: '30kg checked + 10kg cabin', isInternational: false, isSample: true },
    { fromAirportId: ap('ISB'), toAirportId: ap('GIL'), airline: 'Pakistan International Airlines', flightNo: 'PK-605', departureTime: '07:45', arrivalTime: '08:55', duration: '1h 10m', stops: 'Direct', flightClass: 'Economy', fare: 23500, baggageNote: '15kg mountain ATR allowance', isInternational: false, isSample: true },
    { fromAirportId: ap('GIL'), toAirportId: ap('ISB'), airline: 'Pakistan International Airlines', flightNo: 'PK-606', departureTime: '09:30', arrivalTime: '10:40', duration: '1h 10m', stops: 'Direct', flightClass: 'Economy', fare: 23500, baggageNote: '15kg mountain ATR allowance', isInternational: false, isSample: true },
    { fromAirportId: ap('KHI'), toAirportId: ap('ISB'), airline: 'SereneAir', flightNo: 'ER-502', departureTime: '11:00', arrivalTime: '13:00', duration: '2h 00m', stops: 'Direct', flightClass: 'Economy', fare: 22000, baggageNote: '20kg checked + 7kg cabin', isInternational: false, isSample: true },
    { fromAirportId: ap('ISB'), toAirportId: ap('KHI'), airline: 'SereneAir', flightNo: 'ER-503', departureTime: '14:15', arrivalTime: '16:15', duration: '2h 00m', stops: 'Direct', flightClass: 'Economy', fare: 22000, baggageNote: '20kg checked + 7kg cabin', isInternational: false, isSample: true },
    { fromAirportId: ap('KHI'), toAirportId: ap('LHE'), airline: 'AirSial', flightNo: 'PF-143', departureTime: '10:15', arrivalTime: '12:00', duration: '1h 45m', stops: 'Direct', flightClass: 'Economy', fare: 21500, baggageNote: '20kg checked + 7kg cabin', isInternational: false, isSample: true },
    { fromAirportId: ap('LHE'), toAirportId: ap('KHI'), airline: 'AirSial', flightNo: 'PF-144', departureTime: '17:30', arrivalTime: '19:15', duration: '1h 45m', stops: 'Direct', flightClass: 'Economy', fare: 21500, baggageNote: '20kg checked + 7kg cabin', isInternational: false, isSample: true },
    { fromAirportId: ap('LHE'), toAirportId: ap('ISB'), airline: 'Fly Jinnah', flightNo: '9P-670', departureTime: '16:00', arrivalTime: '16:55', duration: '0h 55m', stops: 'Direct', flightClass: 'Economy', fare: 14500, baggageNote: '15kg checked + 7kg cabin', isInternational: false, isSample: true },
    { fromAirportId: ap('KHI'), toAirportId: ap('GWD'), airline: 'Pakistan International Airlines', flightNo: 'PK-503', departureTime: '10:45', arrivalTime: '12:00', duration: '1h 15m', stops: 'Direct', flightClass: 'Economy', fare: 23000, baggageNote: '20kg checked + 7kg cabin', isInternational: false, isSample: true },
    { fromAirportId: ap('GWD'), toAirportId: ap('KHI'), airline: 'Pakistan International Airlines', flightNo: 'PK-504', departureTime: '12:45', arrivalTime: '14:00', duration: '1h 15m', stops: 'Direct', flightClass: 'Economy', fare: 23000, baggageNote: '20kg checked + 7kg cabin', isInternational: false, isSample: true },
    { fromAirportId: ap('KHI'), toAirportId: ap('UET'), airline: 'Fly Jinnah', flightNo: '9P-812', departureTime: '13:30', arrivalTime: '14:50', duration: '1h 20m', stops: 'Direct', flightClass: 'Economy', fare: 22000, baggageNote: '20kg checked + 7kg cabin', isInternational: false, isSample: true },
    { fromAirportId: ap('ISB'), toAirportId: ap('UET'), airline: 'SereneAir', flightNo: 'ER-540', departureTime: '15:10', arrivalTime: '16:40', duration: '1h 30m', stops: 'Direct', flightClass: 'Economy', fare: 24000, baggageNote: '20kg checked + 7kg cabin', isInternational: false, isSample: true },
    { fromAirportId: ap('UET'), toAirportId: ap('ISB'), airline: 'SereneAir', flightNo: 'ER-541', departureTime: '17:20', arrivalTime: '18:50', duration: '1h 30m', stops: 'Direct', flightClass: 'Economy', fare: 24000, baggageNote: '20kg checked + 7kg cabin', isInternational: false, isSample: true },
    { fromAirportId: ap('KHI'), toAirportId: ap('PEW'), airline: 'Airblue', flightNo: 'PA-602', departureTime: '09:00', arrivalTime: '11:05', duration: '2h 05m', stops: 'Direct', flightClass: 'Economy', fare: 22500, baggageNote: '20kg checked + 7kg cabin', isInternational: false, isSample: true },
    { fromAirportId: ap('PEW'), toAirportId: ap('KHI'), airline: 'Airblue', flightNo: 'PA-603', departureTime: '12:00', arrivalTime: '14:05', duration: '2h 05m', stops: 'Direct', flightClass: 'Economy', fare: 22500, baggageNote: '20kg checked + 7kg cabin', isInternational: false, isSample: true },
    { fromAirportId: ap('KHI'), toAirportId: ap('MUX'), airline: 'Pakistan International Airlines', flightNo: 'PK-330', departureTime: '14:00', arrivalTime: '15:30', duration: '1h 30m', stops: 'Direct', flightClass: 'Economy', fare: 20500, baggageNote: '20kg checked + 7kg cabin', isInternational: false, isSample: true },
    { fromAirportId: ap('ISB'), toAirportId: ap('MUX'), airline: 'Airblue', flightNo: 'PA-230', departureTime: '18:15', arrivalTime: '19:20', duration: '1h 05m', stops: 'Direct', flightClass: 'Economy', fare: 17500, baggageNote: '20kg checked + 7kg cabin', isInternational: false, isSample: true },
    { fromAirportId: ap('LHE'), toAirportId: ap('KDU'), airline: 'Pakistan International Airlines', flightNo: 'PK-453', departureTime: '09:40', arrivalTime: '10:55', duration: '1h 15m', stops: 'Direct', flightClass: 'Economy', fare: 26500, baggageNote: '20kg checked + 7kg cabin', isInternational: false, isSample: true },
    // International arrivals
    { fromAirportId: ap('DXB'), toAirportId: ap('ISB'), airline: 'Emirates / PIA Codeshare', flightNo: 'EK-614', departureTime: '03:15', arrivalTime: '07:20', duration: '3h 05m', stops: 'Direct', flightClass: 'Economy', fare: 96000, baggageNote: '30kg checked + onward ISB domestic transfer', isInternational: true, isSample: true },
    { fromAirportId: ap('DXB'), toAirportId: ap('LHE'), airline: 'Emirates', flightNo: 'EK-622', departureTime: '09:30', arrivalTime: '13:35', duration: '3h 05m', stops: 'Direct', flightClass: 'Business', fare: 215000, baggageNote: '40kg checked + lounge access', isInternational: true, isSample: true },
    { fromAirportId: ap('LHR'), toAirportId: ap('ISB'), airline: 'British Airways', flightNo: 'BA-261', departureTime: '18:50', arrivalTime: '07:10', duration: '8h 20m', stops: 'Direct', flightClass: 'Economy', fare: 228000, baggageNote: '2x23kg checked + cabin', isInternational: true, isSample: true },
    { fromAirportId: ap('JFK'), toAirportId: ap('KHI'), airline: 'PIA / Gulf Partner', flightNo: 'PK-712', departureTime: '21:10', arrivalTime: '22:45', duration: '16h 35m', stops: '1 Stop', flightClass: 'Economy', fare: 274000, baggageNote: '2x23kg checked + onward domestic option', isInternational: true, isSample: true },
    { fromAirportId: ap('YYZ'), toAirportId: ap('LHE'), airline: 'Pakistan International Airlines', flightNo: 'PK-798', departureTime: '19:45', arrivalTime: '20:15', duration: '14h 30m', stops: 'Direct', flightClass: 'Economy', fare: 289000, baggageNote: '2x23kg checked + cabin', isInternational: true, isSample: true },
  ]);

  // 5. Sample Users (Travelers - Pakistani & Foreign, plus Guide Users)
  const [tPk1, tPk2, tUk1, tUs1, tAe1, gUser1, gUser2, gUser3, gUser4, gUser5, gUser6, gUserPending] = await db
    .insert(users)
    .values([
      { uid: 'demo-pk-1', name: 'Hamza Tariq', email: 'hamza.tariq@example.com', role: 'traveler', phone: '+92 300 4128901', travelerType: 'Pakistani', country: 'Pakistan', bio: 'Mountain photographer from Lahore exploring Karakoram passes.', onboardingCompleted: true },
      { uid: 'demo-pk-2', name: 'Sana Farooq', email: 'sana.farooq@example.com', role: 'traveler', phone: '+92 321 9821104', travelerType: 'Pakistani', country: 'Pakistan', bio: 'Heritage and culinary traveler based in Karachi.', onboardingCompleted: true },
      { uid: 'demo-uk-1', name: 'Oliver Bennett', email: 'oliver.bennett@example.co.uk', role: 'traveler', phone: '+44 7700 900123', travelerType: 'Foreign', country: 'United Kingdom', bio: 'Trekker visiting Hunza and Skardu from London.', onboardingCompleted: true },
      { uid: 'demo-us-1', name: 'Maya Lin', email: 'maya.lin@example.com', role: 'traveler', phone: '+1 415 555 0198', travelerType: 'Foreign', country: 'United States', bio: 'Architectural historian exploring Taxila and Lahore.', onboardingCompleted: true },
      { uid: 'demo-ae-1', name: 'Rashid Al-Mansoor', email: 'rashid.m@example.ae', role: 'traveler', phone: '+971 50 555 0144', travelerType: 'Foreign', country: 'United Arab Emirates', bio: 'Coastal traveler interested in Gwadar & Quetta.', onboardingCompleted: true },
      // Guide users
      { uid: 'guide-karim', name: 'Karim Ullah Baig', email: 'karim.baig@safarpakistan.pk', role: 'guide', phone: '+92 345 5012201', travelerType: 'Pakistani', country: 'Pakistan', bio: 'Licensed high-altitude & cultural guide across Hunza, Skardu & Fairy Meadows.', onboardingCompleted: true },
      { uid: 'guide-zainab', name: 'Zainab Gillani', email: 'zainab.gillani@safarpakistan.pk', role: 'guide', phone: '+92 301 7742310', travelerType: 'Pakistani', country: 'Pakistan', bio: 'Mughal architecture & Gandhara archaeologist leading tours in Lahore, Taxila & Multan.', onboardingCompleted: true },
      { uid: 'guide-kamran', name: 'Kamran Khan Afridi', email: 'kamran.afridi@safarpakistan.pk', role: 'guide', phone: '+92 333 9123405', travelerType: 'Pakistani', country: 'Pakistan', bio: 'Swat, Peshawar & Hazara expedition specialist fluent in English, Urdu, and Pashto.', onboardingCompleted: true },
      { uid: 'guide-behram', name: 'Behram Baloch', email: 'behram.baloch@safarpakistan.pk', role: 'guide', phone: '+92 312 8821940', travelerType: 'Pakistani', country: 'Pakistan', bio: 'Balochistan coastal and plateau guide for Quetta, Hanna Lake, and Gwadar.', onboardingCompleted: true },
      { uid: 'guide-faisal', name: 'Faisal Abbasi', email: 'faisal.abbasi@safarpakistan.pk', role: 'guide', phone: '+92 344 5109234', travelerType: 'Pakistani', country: 'Pakistan', bio: 'Family-friendly Hazara & Northern foothills guide for Murree, Abbottabad, Mansehra & Naran.', onboardingCompleted: true },
      { uid: 'guide-salman-mehmood', name: 'Salman Mehmood', email: 'salman.mehmood@safarpakistan.pk', role: 'guide', phone: '+92 315 5408821', travelerType: 'Pakistani', country: 'Pakistan', bio: 'Verified tour guide specializing in Islamabad, Murree, Naran-Kaghan, Hunza & Skardu private and group expeditions.', onboardingCompleted: true },
      { uid: 'guide-pending-ayesha', name: 'Ayesha Siddiqa', email: 'ayesha.s@example.com', role: 'guide', phone: '+92 331 4401290', travelerType: 'Pakistani', country: 'Pakistan', bio: 'Art historian specializing in Karachi & Multan craft tours.', onboardingCompleted: true },
    ])
    .returning();

  // 6. Guides
  const [guideKarim, guideZainab, guideKamran, guideBehram] = await db
    .insert(guides)
    .values([
      { userId: gUser1.id, experienceYears: 11, languages: 'English, Urdu, Burushaski, Shina', citiesCovered: 'Hunza, Skardu, Fairy Meadows', feePerDay: 8500, rating: 4.9, approved: true, available: true, bio: '11 years guiding international trekkers and photographers through Gilgit-Baltistan valleys and Baltoro approaches.' },
      { userId: gUser2.id, experienceYears: 8, languages: 'English, Urdu, Punjabi, French', citiesCovered: 'Lahore, Taxila, Multan, Islamabad', feePerDay: 7500, rating: 4.9, approved: true, available: true, bio: 'M.Phil Heritage researcher offering deep historical storytelling across Mughal Lahore and UNESCO Gandhara sites.' },
      { userId: gUser3.id, experienceYears: 9, languages: 'English, Urdu, Pashto', citiesCovered: 'Swat, Peshawar, Mansehra', feePerDay: 7000, rating: 4.8, approved: true, available: true, bio: 'Born in Mingora; crafts seamless Swat alpine routes and walled-city heritage walks in Peshawar.' },
      { userId: gUser4.id, experienceYears: 7, languages: 'English, Urdu, Balochi, Brahui', citiesCovered: 'Quetta, Gwadar, Karachi', feePerDay: 8000, rating: 4.8, approved: true, available: true, bio: 'Expert Balochistan expedition leader guiding Makran Coastal Highway, Koh-e-Batil, and Hanna-Urak trails.' },
      { userId: gUser5.id, experienceYears: 6, languages: 'English, Urdu, Hindko', citiesCovered: 'Murree, Abbottabad, Mansehra, Naran-Kaghan', feePerDay: 6000, rating: 4.7, approved: true, available: true, bio: 'Dedicated Hazara & Kaghan family itinerary planner focusing on smooth logistics and scenic trails.' },
      { userId: gUser6.id, experienceYears: 6, languages: 'English, Urdu, Punjabi', citiesCovered: 'Islamabad, Murree, Hunza, Skardu, Naran-Kaghan', feePerDay: 7200, rating: 4.9, approved: true, available: true, bio: 'Dedicated northern & capital expedition guide organizing scenic road trips, photography stops, and seamless mountain hotel logistics.' },
      { userId: gUserPending.id, experienceYears: 4, languages: 'English, Urdu, Sindhi', citiesCovered: 'Karachi, Multan', feePerDay: 6500, rating: 4.6, approved: false, available: true, bio: 'Application pending admin review: cultural & museum guide for southern heritage trails.' },
    ])
    .returning();

  // 7. Sample Bookings & Payments
  const hunzaId = cityBySlug.get('hunza')!;
  const lahoreId = cityBySlug.get('lahore')!;
  const quettaId = cityBySlug.get('quetta')!;
  const gwadarId = cityBySlug.get('gwadar')!;

  const [b1, b2, b3] = await db
    .insert(bookings)
    .values([
      { userId: tUk1.id, cityId: hunzaId, guideId: guideKarim.id, hotelName: 'Darbar Hotel Karimabad', transportPref: 'Flight + Jeep', budgetLevel: 'Standard', startDate: '2026-05-14', days: 5, persons: 2, totalCost: 194500, status: 'Upcoming' },
      { userId: tPk1.id, cityId: lahoreId, guideId: guideZainab.id, hotelName: 'Avari Xpress Gulberg', transportPref: 'Motorway Coach', budgetLevel: 'Standard', startDate: '2026-03-10', days: 3, persons: 2, totalCost: 78900, status: 'Completed' },
      { userId: tAe1.id, cityId: gwadarId, guideId: guideBehram.id, hotelName: 'Zaver Pearl Continental Gwadar', transportPref: 'Flight', budgetLevel: 'Luxury', startDate: '2026-12-22', days: 3, persons: 1, totalCost: 148500, status: 'Upcoming' },
    ])
    .returning();

  await db.insert(payments).values([
    { bookingId: b1.id, amount: b1.totalCost, method: 'Card', status: 'Paid', referenceCode: 'SP-CARD-89421', paidAt: new Date() },
    { bookingId: b2.id, amount: b2.totalCost, method: 'JazzCash', status: 'Paid', referenceCode: 'SP-JC-44102', paidAt: new Date() },
    { bookingId: b3.id, amount: b3.totalCost, method: 'Card', status: 'Paid', referenceCode: 'SP-CARD-55190', paidAt: new Date() },
  ]);

  // 8. Sample Reviews
  await db.insert(reviews).values([
    { userId: tUk1.id, cityId: hunzaId, guideId: guideKarim.id, rating: 5, comment: 'Attabad Lake and Duikar sunset were unforgettable. Karim arranged our Gilgit transfer and Baltit Fort entry seamlessly.', approved: true },
    { userId: tPk1.id, cityId: lahoreId, guideId: guideZainab.id, rating: 5, comment: 'Zainab brought Delhi Gate and Wazir Khan Mosque to life. Fort Road Food Street view at night was incredible.', approved: true },
    { userId: tUs1.id, cityId: cityBySlug.get('taxila')!, guideId: guideZainab.id, rating: 5, comment: 'Taxila Museum and Jaulian Monastery exceeded every expectation—essential stop for anyone visiting Islamabad.', approved: true },
    { userId: tPk2.id, cityId: quettaId, guideId: guideBehram.id, rating: 5, comment: 'Hanna Lake morning serenity and Urak apple orchards made Quetta the highlight of our autumn trip.', approved: true },
    { userId: tAe1.id, cityId: cityBySlug.get('swat')!, guideId: guideKamran.id, rating: 4, comment: 'Kalam river trout and Malam Jabba chairlift views were breathtaking; Kamran handled every road stop smoothly.', approved: true },
  ]);

  // 9. Sample Chat Messages
  await db.insert(messages).values([
    { senderId: tUk1.id, receiverId: gUser1.id, bookingId: b1.id, message: 'Hi Karim! Our flight into Gilgit lands at 08:55 AM on May 14. Will a jeep be waiting outside arrivals?', isRead: true },
    { senderId: gUser1.id, receiverId: tUk1.id, bookingId: b1.id, message: 'Welcome to Pakistan, Oliver! Yes, I will meet you right outside Gilgit Airport arrivals with a 4x4 Prado and warm kahwa.', isRead: false },
  ]);

  console.log('Seed complete: 16 cities populated.');
}
