import {
  CATCHMENT_LOCATIONS,
  CENTRAL_LAB_HUB,
  MAJOR_CITIES,
  OUTSTATION_COLLECTION_POLICY,
  type CatchmentLocation,
  type CorridorId,
} from './serviceCoverage';

export interface LocationPageSpec {
  slug: string;
  name: string;
  shortLabel: string;
  state: 'Haryana' | 'Delhi' | 'Rajasthan';
  corridorLabel: string;
  title: string;
  description: string;
  routeWindow: string;
  minOrderInr: number;
  branchInPreparation: boolean;
  intro: string;
  highlights: readonly string[];
  villages: readonly CatchmentLocation[];
  nearbySlugs: readonly string[];
}

const citiesById = new Map(MAJOR_CITIES.map((city) => [city.id, city]));

function villagesForCorridor(corridor: CorridorId): readonly CatchmentLocation[] {
  return CATCHMENT_LOCATIONS.filter((loc) => loc.corridor === corridor);
}

function buildCitySpec(config: {
  slug: string;
  cityId: string;
  shortLabel: string;
  title?: string;
  corridorForVillages?: CorridorId;
  extraHighlights?: readonly string[];
  nearbySlugs: readonly string[];
}): LocationPageSpec {
  const city = citiesById.get(config.cityId);
  if (!city) {
    throw new Error(`Missing city metadata for ${config.cityId}`);
  }
  const villages = config.corridorForVillages ? villagesForCorridor(config.corridorForVillages) : [];
  const highlights = Array.from(
    new Set([city.name, ...city.synonyms, ...(config.extraHighlights ?? [])]),
  );
  const title = config.title ?? `Blood Test & Home Collection in ${city.name} | Sawariya Diagnostic`;
  const minText =
    city.minOrderInr > 0
      ? `Extended home sample collection on orders ₹${city.minOrderInr.toLocaleString('en-IN')}+`
      : 'No minimum order in local Charkhi Dadri catchment';
  const villageClause =
    villages.length > 0 ? ` covering ${villages.length} listed towns & villages` : '';
  const description = `Doorstep blood tests, CBC, Thyroid, HbA1c & Lipid panels in ${city.name}${villageClause}. ${minText}. Samples processed in-house at Charkhi Dadri with OTP report download.`;

  return {
    slug: config.slug,
    name: city.name,
    shortLabel: config.shortLabel,
    state: city.state,
    corridorLabel: city.corridor,
    title,
    description,
    routeWindow: city.routeWindow,
    minOrderInr: city.minOrderInr,
    branchInPreparation: Boolean(city.branchInPreparation),
    intro: `${city.note} All blood and urine specimens collected in ${city.name} travel in temperature-monitored cold-chain boxes to our central lab (${CENTRAL_LAB_HUB.address}), with OTP-verified online report download in 2–12 hours.`,
    highlights,
    villages,
    nearbySlugs: config.nearbySlugs,
  };
}

function buildCorridorSpec(config: {
  slug: string;
  name: string;
  shortLabel: string;
  corridor: CorridorId;
  corridorLabel: string;
  routeWindow: string;
  minOrderInr: number;
  distanceNote: string;
  nearbySlugs: readonly string[];
}): LocationPageSpec {
  const villages = villagesForCorridor(config.corridor);
  const highlights = villages.slice(0, 6).map((v) => v.name);
  const minText =
    config.minOrderInr > 0
      ? `Orders ₹${config.minOrderInr.toLocaleString('en-IN')}+`
      : 'No outstation minimum order';

  return {
    slug: config.slug,
    name: config.name,
    shortLabel: config.shortLabel,
    state: 'Haryana',
    corridorLabel: config.corridorLabel,
    title: `Blood Test & Home Collection in ${config.name} | Sawariya Diagnostic`,
    description: `Doorstep blood collection across ${villages.length} towns & villages in ${config.name} (${config.routeWindow}). ${minText}. Published lab rates & OTP-verified reports.`,
    routeWindow: config.routeWindow,
    minOrderInr: config.minOrderInr,
    branchInPreparation: false,
    intro: `Morning doorstep blood sample collection across all ${villages.length} listed villages in ${config.name} (${config.distanceNote}). Single-prick vacutainer specimens are carried in cold-chain boxes directly to our central 24×7 laboratory in Charkhi Dadri.`,
    highlights,
    villages,
    nearbySlugs: config.nearbySlugs,
  };
}

export const LOCATION_PAGES: readonly LocationPageSpec[] = [
  buildCitySpec({
    slug: 'blood-test-charkhi-dadri',
    cityId: 'charkhi-dadri',
    shortLabel: 'Charkhi Dadri Hub',
    corridorForVillages: 'Charkhi Dadri Central',
    extraHighlights: ['Badhra', 'Jhojhu Kalan', 'Bond Kalan', 'Rawaldhi'],
    nearbySlugs: ['blood-test-badhra', 'blood-test-jhojhu-kalan', 'blood-test-bond-kalan'],
  }),
  buildCorridorSpec({
    slug: 'blood-test-badhra',
    name: 'Badhra Tehsil',
    shortLabel: 'Badhra (12 Villages)',
    corridor: 'Badhra Tehsil',
    corridorLabel: 'Badhra Tehsil Catchment',
    routeWindow: '07:30 AM – 10:00 AM',
    minOrderInr: 0,
    distanceNote: 'approx. 18–26 km via Badhra–Loharu route',
    nearbySlugs: ['blood-test-charkhi-dadri', 'blood-test-jhojhu-kalan', 'blood-test-loharu'],
  }),
  buildCorridorSpec({
    slug: 'blood-test-jhojhu-kalan',
    name: 'Jhojhu Kalan',
    shortLabel: 'Jhojhu Kalan (11 Villages)',
    corridor: 'Jhojhu Kalan Sub-Tehsil',
    corridorLabel: 'Jhojhu Kalan Sub-Tehsil Catchment',
    routeWindow: '07:30 AM – 10:30 AM',
    minOrderInr: 0,
    distanceNote: 'approx. 14–22 km from Loharu Road hub',
    nearbySlugs: ['blood-test-charkhi-dadri', 'blood-test-badhra', 'blood-test-mahendragarh'],
  }),
  buildCorridorSpec({
    slug: 'blood-test-bond-kalan',
    name: 'Bond Kalan & Ranila',
    shortLabel: 'Bond Kalan (9 Villages)',
    corridor: 'Bond Kalan Sub-Tehsil',
    corridorLabel: 'Bond Kalan Sub-Tehsil Catchment',
    routeWindow: '07:30 AM – 10:30 AM',
    minOrderInr: 0,
    distanceNote: 'approx. 16–25 km across Bond–Ranila corridor',
    nearbySlugs: ['blood-test-charkhi-dadri', 'blood-test-bhiwani', 'blood-test-rohtak'],
  }),
  buildCitySpec({
    slug: 'blood-test-bhiwani',
    cityId: 'bhiwani',
    shortLabel: 'Bhiwani & Rawaldhi',
    corridorForVillages: 'Rawaldhi & Bhiwani Corridor',
    nearbySlugs: ['blood-test-charkhi-dadri', 'blood-test-bond-kalan', 'blood-test-rohtak'],
  }),
  buildCitySpec({
    slug: 'blood-test-loharu',
    cityId: 'loharu',
    shortLabel: 'Loharu & Bahal (39)',
    corridorForVillages: 'Loharu Corridor',
    nearbySlugs: ['blood-test-badhra', 'blood-test-charkhi-dadri', 'blood-test-mahendragarh'],
  }),
  buildCitySpec({
    slug: 'blood-test-mahendragarh',
    cityId: 'mahendragarh',
    shortLabel: 'Mahendragarh (48)',
    corridorForVillages: 'Mahendragarh Corridor',
    nearbySlugs: ['blood-test-narnaul', 'blood-test-jhojhu-kalan', 'blood-test-rewari'],
  }),
  buildCitySpec({
    slug: 'blood-test-narnaul',
    cityId: 'narnaul',
    shortLabel: 'Narnaul & Ateli (54)',
    corridorForVillages: 'Narnaul Corridor',
    nearbySlugs: ['blood-test-mahendragarh', 'blood-test-rewari', 'blood-test-charkhi-dadri'],
  }),
  buildCitySpec({
    slug: 'blood-test-rewari',
    cityId: 'rewari',
    shortLabel: 'Rewari & Dharuhera',
    nearbySlugs: ['blood-test-narnaul', 'blood-test-gurugram', 'blood-test-jhajjar'],
  }),
  buildCitySpec({
    slug: 'blood-test-jhajjar',
    cityId: 'jhajjar',
    shortLabel: 'Jhajjar & Bahadurgarh',
    nearbySlugs: ['blood-test-rohtak', 'blood-test-delhi', 'blood-test-gurugram'],
  }),
  buildCitySpec({
    slug: 'blood-test-rohtak',
    cityId: 'rohtak',
    shortLabel: 'Rohtak Corridor',
    nearbySlugs: ['blood-test-bhiwani', 'blood-test-jhajjar', 'blood-test-charkhi-dadri'],
  }),
  buildCitySpec({
    slug: 'blood-test-gurugram',
    cityId: 'gurugram',
    shortLabel: 'Gurugram NCR',
    nearbySlugs: ['blood-test-delhi', 'blood-test-rewari', 'blood-test-jhajjar'],
  }),
  buildCitySpec({
    slug: 'blood-test-delhi',
    cityId: 'delhi',
    shortLabel: 'Delhi NCR',
    nearbySlugs: ['blood-test-gurugram', 'blood-test-jhajjar', 'blood-test-charkhi-dadri'],
  }),
];

export const LOCATION_PAGES_BY_SLUG = new Map(
  LOCATION_PAGES.map((page) => [page.slug, page]),
);

export function getOutstationMinimumSummary(spec: LocationPageSpec): string {
  return spec.minOrderInr > 0
    ? `Orders ₹${spec.minOrderInr.toLocaleString('en-IN')}+ (${OUTSTATION_COLLECTION_POLICY.states.join(', ')})`
    : 'No outstation minimum order';
}
