export interface SeedCountry {
  name: string;
  isoCode: string;
  currency: string;
  visaGuidance: string;
  embassyContact: string;
}

export const SEED_COUNTRIES: SeedCountry[] = [
  { name: 'Pakistan', isoCode: 'PK', currency: 'PKR', visaGuidance: 'Domestic traveler — CNIC required for domestic flights and hotel check-in.', embassyContact: 'Ministry of Foreign Affairs Islamabad: +92 51 920 3011' },
  { name: 'United Kingdom', isoCode: 'GB', currency: 'GBP', visaGuidance: 'Eligible for Pakistan Online Visa Prior to Arrival (tourist e-Visa). Valid passport (6+ months) and hotel booking confirmation recommended.', embassyContact: 'British High Commission Islamabad: +92 51 201 2000' },
  { name: 'United States', isoCode: 'US', currency: 'USD', visaGuidance: 'Eligible for Pakistan Online Visa Prior to Arrival (tourist e-Visa). Register trip with STEP and keep digital passport copy.', embassyContact: 'U.S. Embassy Islamabad: +92 51 201 4000' },
  { name: 'United Arab Emirates', isoCode: 'AE', currency: 'AED', visaGuidance: 'Eligible for Pakistan e-Visa Prior to Arrival. Direct flights available to ISB, LHE, KHI, PEW, MUX, and UET.', embassyContact: 'UAE Embassy Islamabad: +92 51 209 9999' },
  { name: 'Saudi Arabia', isoCode: 'SA', currency: 'SAR', visaGuidance: 'Eligible for Pakistan Online Tourist e-Visa. Multiple daily direct connections to Islamabad, Lahore, Karachi, and Multan.', embassyContact: 'Royal Embassy of Saudi Arabia Islamabad: +92 51 260 0900' },
  { name: 'Canada', isoCode: 'CA', currency: 'CAD', visaGuidance: 'Eligible for Pakistan Online Visa Prior to Arrival. Carry printed e-Visa approval letter for airline check-in.', embassyContact: 'High Commission of Canada Islamabad: +92 51 208 6000' },
  { name: 'Australia', isoCode: 'AU', currency: 'AUD', visaGuidance: 'Eligible for Pakistan e-Visa Prior to Arrival. High-altitude trekking in Gilgit-Baltistan requires travel insurance.', embassyContact: 'Australian High Commission Islamabad: +92 51 835 5500' },
  { name: 'Germany', isoCode: 'DE', currency: 'EUR', visaGuidance: 'Eligible for Pakistan e-Visa Prior to Arrival. Mountain flights to Skardu/Gilgit are weather-dependent; keep 1 buffer day.', embassyContact: 'German Embassy Islamabad: +92 51 227 9430' },
  { name: 'France', isoCode: 'FR', currency: 'EUR', visaGuidance: 'Eligible for Pakistan e-Visa Prior to Arrival. NOC is no longer required for most open tourist zones in Gilgit-Baltistan.', embassyContact: 'French Embassy Islamabad: +92 51 201 1414' },
  { name: 'China', isoCode: 'CN', currency: 'CNY', visaGuidance: 'Pakistan Online Visa available; overland crossing via Khunjerab Pass (Hunza) operates May–November weather permitting.', embassyContact: 'Chinese Embassy Islamabad: +92 51 849 6167' },
  { name: 'Japan', isoCode: 'JP', currency: 'JPY', visaGuidance: 'Eligible for Pakistan Visa Prior to Arrival (free tourist e-Visa category applies for select cohorts; verify current NADRA portal).', embassyContact: 'Embassy of Japan Islamabad: +92 51 907 2500' },
  { name: 'Turkey', isoCode: 'TR', currency: 'TRY', visaGuidance: 'Eligible for Pakistan Online Tourist e-Visa with quick digital processing.', embassyContact: 'Turkish Embassy Islamabad: +92 51 831 9800' },
  { name: 'Malaysia', isoCode: 'MY', currency: 'MYR', visaGuidance: 'Eligible for Pakistan Online Tourist e-Visa; direct flights from Kuala Lumpur to Islamabad and Lahore.', embassyContact: 'High Commission of Malaysia Islamabad: +92 51 207 2900' },
  { name: 'Singapore', isoCode: 'SG', currency: 'SGD', visaGuidance: 'Eligible for Pakistan Online Visa Prior to Arrival.', embassyContact: 'Consulate General of Singapore Karachi: +92 21 3586 5881' },
  { name: 'South Korea', isoCode: 'KR', currency: 'KRW', visaGuidance: 'Eligible for Pakistan Online Tourist e-Visa; popular for Taxila Gandhara heritage and Hunza treks.', embassyContact: 'Embassy of Republic of Korea Islamabad: +92 51 227 9380' },
  { name: 'Netherlands', isoCode: 'NL', currency: 'EUR', visaGuidance: 'Eligible for Pakistan Online Visa Prior to Arrival.', embassyContact: 'Embassy of the Netherlands Islamabad: +92 51 200 4444' },
  { name: 'Norway', isoCode: 'NO', currency: 'NOK', visaGuidance: 'Eligible for Pakistan Online Visa Prior to Arrival.', embassyContact: 'Royal Norwegian Embassy Islamabad: +92 51 207 7700' },
  { name: 'Italy', isoCode: 'IT', currency: 'EUR', visaGuidance: 'Eligible for Pakistan Online Visa Prior to Arrival.', embassyContact: 'Embassy of Italy Islamabad: +92 51 283 3183' },
  { name: 'Spain', isoCode: 'ES', currency: 'EUR', visaGuidance: 'Eligible for Pakistan Online Visa Prior to Arrival.', embassyContact: 'Embassy of Spain Islamabad: +92 51 208 8777' },
  { name: 'Switzerland', isoCode: 'CH', currency: 'CHF', visaGuidance: 'Eligible for Pakistan Online Visa Prior to Arrival.', embassyContact: 'Embassy of Switzerland Islamabad: +92 51 209 8800' },
  { name: 'Qatar', isoCode: 'QA', currency: 'QAR', visaGuidance: 'Eligible for Pakistan Online Visa Prior to Arrival. Direct Qatar Airways routes into ISB, LHE, KHI, MUX, PEW.', embassyContact: 'Embassy of Qatar Islamabad: +92 51 209 5555' },
  { name: 'Kuwait', isoCode: 'KW', currency: 'KWD', visaGuidance: 'Eligible for Pakistan Online Visa Prior to Arrival.', embassyContact: 'Embassy of Kuwait Islamabad: +92 51 227 9413' },
  { name: 'Oman', isoCode: 'OM', currency: 'OMR', visaGuidance: 'Eligible for Pakistan Online Visa Prior to Arrival; coastal heritage links with Gwadar.', embassyContact: 'Embassy of Oman Islamabad: +92 51 227 7489' },
  { name: 'Bahrain', isoCode: 'BH', currency: 'BHD', visaGuidance: 'Eligible for Pakistan Online Visa Prior to Arrival.', embassyContact: 'Embassy of Bahrain Islamabad: +92 51 282 1411' },
  { name: 'Thailand', isoCode: 'TH', currency: 'THB', visaGuidance: 'Eligible for Pakistan Online Tourist e-Visa; Buddhist heritage circuits in Taxila & Swat require standard e-Visa.', embassyContact: 'Royal Thai Embassy Islamabad: +92 51 843 1270' },
  { name: 'Indonesia', isoCode: 'ID', currency: 'IDR', visaGuidance: 'Eligible for Pakistan Online Visa Prior to Arrival.', embassyContact: 'Embassy of Indonesia Islamabad: +92 51 283 2017' },
  { name: 'New Zealand', isoCode: 'NZ', currency: 'NZD', visaGuidance: 'Eligible for Pakistan Online Visa Prior to Arrival.', embassyContact: 'NZ Consulate General Karachi: +92 21 3568 1882' },
  { name: 'Sweden', isoCode: 'SE', currency: 'SEK', visaGuidance: 'Eligible for Pakistan Online Visa Prior to Arrival.', embassyContact: 'Embassy of Sweden Islamabad: +92 51 209 8700' },
  { name: 'Denmark', isoCode: 'DK', currency: 'DKK', visaGuidance: 'Eligible for Pakistan Online Visa Prior to Arrival.', embassyContact: 'Royal Danish Embassy Islamabad: +92 51 209 9800' },
  { name: 'Ireland', isoCode: 'IE', currency: 'EUR', visaGuidance: 'Eligible for Pakistan Online Visa Prior to Arrival.', embassyContact: 'Honorary Consulate of Ireland Karachi: +92 21 3583 7891' },
  { name: 'Poland', isoCode: 'PL', currency: 'PLN', visaGuidance: 'Eligible for Pakistan Online Visa Prior to Arrival.', embassyContact: 'Embassy of Poland Islamabad: +92 51 260 0844' },
  { name: 'Egypt', isoCode: 'EG', currency: 'EGP', visaGuidance: 'Pakistan Tourist Visa required via NADRA e-Visa portal prior to departure.', embassyContact: 'Embassy of Egypt Islamabad: +92 51 220 9072' },
  { name: 'Jordan', isoCode: 'JO', currency: 'JOD', visaGuidance: 'Eligible for Pakistan Online Visa Prior to Arrival.', embassyContact: 'Embassy of Jordan Islamabad: +92 51 260 0915' },
  { name: 'South Africa', isoCode: 'ZA', currency: 'ZAR', visaGuidance: 'Eligible for Pakistan Online Visa Prior to Arrival.', embassyContact: 'South African High Commission Islamabad: +92 51 265 5300' },
  { name: 'Brazil', isoCode: 'BR', currency: 'BRL', visaGuidance: 'Eligible for Pakistan Online Visa Prior to Arrival.', embassyContact: 'Embassy of Brazil Islamabad: +92 51 227 9690' },
];

export interface SeedAirport {
  name: string;
  city: string;
  iataCode: string;
  country: string;
  isWeatherDependent: boolean;
}

export const SEED_AIRPORTS: SeedAirport[] = [
  { name: 'Islamabad International Airport', city: 'Islamabad', iataCode: 'ISB', country: 'Pakistan', isWeatherDependent: false },
  { name: 'Allama Iqbal International Airport', city: 'Lahore', iataCode: 'LHE', country: 'Pakistan', isWeatherDependent: false },
  { name: 'Jinnah International Airport', city: 'Karachi', iataCode: 'KHI', country: 'Pakistan', isWeatherDependent: false },
  { name: 'Bacha Khan International Airport', city: 'Peshawar', iataCode: 'PEW', country: 'Pakistan', isWeatherDependent: false },
  { name: 'Quetta International Airport', city: 'Quetta', iataCode: 'UET', country: 'Pakistan', isWeatherDependent: false },
  { name: 'Multan International Airport', city: 'Multan', iataCode: 'MUX', country: 'Pakistan', isWeatherDependent: false },
  { name: 'Gwadar International Airport', city: 'Gwadar', iataCode: 'GWD', country: 'Pakistan', isWeatherDependent: false },
  { name: 'Skardu Airport', city: 'Skardu', iataCode: 'KDU', country: 'Pakistan', isWeatherDependent: true },
  { name: 'Gilgit Airport', city: 'Gilgit', iataCode: 'GIL', country: 'Pakistan', isWeatherDependent: true },
  { name: 'Dubai International Airport', city: 'Dubai', iataCode: 'DXB', country: 'United Arab Emirates', isWeatherDependent: false },
  { name: 'London Heathrow Airport', city: 'London', iataCode: 'LHR', country: 'United Kingdom', isWeatherDependent: false },
  { name: 'John F. Kennedy International Airport', city: 'New York', iataCode: 'JFK', country: 'United States', isWeatherDependent: false },
  { name: 'Toronto Pearson International Airport', city: 'Toronto', iataCode: 'YYZ', country: 'Canada', isWeatherDependent: false },
];

export const artworkUrl = (
  theme: 'north' | 'central' | 'south' | 'west' | 'place' | 'food' | 'hotel',
  slug: string,
  label: string,
) => `/api/artwork/${theme}/${encodeURIComponent(slug)}?label=${encodeURIComponent(label)}`;

export const GENERATED_PHOTOS = {
  hunza: '/src/assets/images/hero_hunza_karakoram_1797067426057.jpg',
  hunzaAttabad: '/src/assets/images/hero_hunza_karakoram_1797067426057.jpg',
  skardu: '/src/assets/images/city_skardu_shangrila_1797070250903.jpg',
  skarduValley: '/src/assets/images/city_skardu_shangrila_1797070250903.jpg',
  swat: '/src/assets/images/city_swat_valley_1797067426058.jpg',
  swatValley: '/src/assets/images/city_swat_valley_1797067426058.jpg',
  naran: '/src/assets/images/city_naran_saifulmalook_1797070251685.jpg',
  fairyMeadows: '/src/assets/images/city_fairy_meadows_1797070698703.jpg',
  murree: '/src/assets/images/city_murree_hills_1797070696507.jpg',
  abbottabad: '/src/assets/images/city_abbottabad_thandiani_1797070698503.jpg',
  abbottabadThandiani: '/src/assets/images/city_abbottabad_thandiani_1797070698503.jpg',
  mansehra: '/src/assets/images/city_mansehra_shinkiari_1797070697823.jpg',
  mansehraShinkiari: '/src/assets/images/city_mansehra_shinkiari_1797070697823.jpg',
  peshawar: '/src/assets/images/city_peshawar_heritage_1797070252027.jpg',
  lahore: '/src/assets/images/city_lahore_heritage_1797067427043.jpg',
  islamabad: '/src/assets/images/city_islamabad_faisal_1797070251372.jpg',
  taxila: '/src/assets/images/city_taxila_stupa_1797070697873.jpg',
  multan: '/src/assets/images/city_multan_shrine_1797070252257.jpg',
  karachi: '/src/assets/images/city_karachi_monument_1797070252524.jpg',
  gwadar: '/src/assets/images/city_gwadar_coast_1797067427544.jpg',
  quetta: '/src/assets/images/city_quetta_hanna_1797067426890.jpg',
  quettaUrak: '/src/assets/images/city_quetta_urak_1797070696608.jpg',
  quettaHannaAlt: '/src/assets/images/city_quetta_hanna_1797067426890.jpg',
  baltitFort: '/src/assets/images/place_baltit_fort_1797074442409.jpg',
  deosai: '/src/assets/images/place_deosai_sheosar_1797074442414.jpg',
  lahoreFort: '/src/assets/images/place_lahore_fort_1797074443957.jpg',
  pakistanMonument: '/src/assets/images/place_pakistan_monument_1797074443931.jpg',
  mohattaPalace: '/src/assets/images/place_mohatta_palace_1797074443735.jpg',
  cliftonCoast: '/src/assets/images/place_clifton_coast_1797074445162.jpg',
  cuisine: '/src/assets/images/pakistani_cuisine_feast_1797067426332.jpg',
  foodTrout: '/src/assets/images/food_swat_trout_1797076078550.jpg',
  foodChapliKabab: '/src/assets/images/food_chapli_kabab_1797076078835.jpg',
  foodKarahiNihari: '/src/assets/images/food_mutton_karahi_nihari_1797076077762.jpg',
  foodChaiPakora: '/src/assets/images/food_chai_pakora_kahwa_1797076079237.jpg',
  foodBiryaniPulao: '/src/assets/images/food_biryani_pulao_1797076079640.jpg',
  foodSweets: '/src/assets/images/food_halwa_falooda_jalebi_1797076079741.jpg',
  hotelCottage: '/src/assets/images/hotel_mountain_cottage_1797077228904.jpg',
  hotelHeritage: '/src/assets/images/hotel_heritage_resort_1797077229979.jpg',
  hotelHostel: '/src/assets/images/hotel_aesthetic_hostel_1797077230281.jpg',
  hotelCityLuxury: '/src/assets/images/hotel_city_luxury_1797077230139.jpg',
  sarfarangaDesert: '/src/assets/images/gallery_sarfaranga_desert_1797077229701.jpg',
  orchardsGardens: '/src/assets/images/gallery_orchards_gardens_1797077231629.jpg',
  kalamSnowForest1: '/assets/aistudio/WhatsApp_Image_2026-12-12_at_9.16.33_PM_61ea2cca.jpeg',
  kalamSnowForest2: '/assets/aistudio/WhatsApp_Image_2026-12-12_at_9.16.38_PM_8cc1abe2.jpeg',
  kalamSnowValley: '/assets/aistudio/WhatsApp_Image_2026-12-12_at_9.16.40_PM_e61d8964.jpeg',
  kalamTwilight: '/assets/aistudio/WhatsApp_Image_2026-12-12_at_9.18.14_PM_275ece56.jpeg',
  kalamRiverValley: '/assets/aistudio/WhatsApp_Image_2026-12-12_at_9.18.10_PM_9c2f88d0.jpeg',
  kalamMahodandBoats: '/assets/aistudio/WhatsApp_Image_2026-12-12_at_9.14.49_PM__1__ace8f941.jpeg',
};
