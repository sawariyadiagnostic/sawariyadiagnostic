export interface CentralLabHub {
  name: string;
  address: string;
  locality: string;
  region: string;
  postalCode: string;
  country: 'IN';
  labHours: string;
  homeCollectionHours: string;
  reportTurnaround: string;
  phone: string;
  whatsapp: string;
  email: string;
  mapsUrl: string;
}

export const CENTRAL_LAB_HUB: CentralLabHub = {
  name: 'Sawariya Diagnostic Lab',
  address: '1st Floor, Opposite R.S. Sangwan Hospital, Loharu Road, Charkhi Dadri, Haryana 127306',
  locality: 'Charkhi Dadri',
  region: 'Haryana',
  postalCode: '127306',
  country: 'IN',
  labHours: 'Lab open 24*7',
  homeCollectionHours: '07:00 AM–07:00 PM',
  reportTurnaround: 'Reports verified within 12 hours',
  phone: '+91 99919 41207',
  whatsapp: '919991941207',
  email: 'info@sawariyadiagnostics.com',
  mapsUrl: 'https://maps.app.goo.gl/Kcxzwy1dq65FB6g8A',
};

export interface OutstationCollectionPolicy {
  minimumOrderInr: number;
  states: readonly ['Haryana', 'Delhi', 'Rajasthan'];
  note: string;
}

export const OUTSTATION_COLLECTION_POLICY: OutstationCollectionPolicy = {
  minimumOrderInr: 1000,
  states: ['Haryana', 'Delhi', 'Rajasthan'],
  note: 'Orders of ₹1,000 or more qualify for home sample collection requests across all of Haryana, Delhi, and Rajasthan, subject to slot and route confirmation with the lab desk.',
};

export interface BranchExpansionNotice {
  corridors: readonly ['Mahendragarh', 'Narnaul'];
  status: 'in_preparation';
  inPersonVisitOpen: false;
  homeCollectionAvailable: true;
  title: string;
  note: string;
}

export const BRANCH_EXPANSION_NOTICE: BranchExpansionNotice = {
  corridors: ['Mahendragarh', 'Narnaul'],
  status: 'in_preparation',
  inPersonVisitOpen: false,
  homeCollectionAvailable: true,
  title: 'Mahendragarh & Narnaul Branch Lab — In Preparation',
  note: 'A smaller branch laboratory serving Mahendragarh & Narnaul is currently in preparation and is not yet open for in-person lab visits. Doorstep home sample collection IS already active across both corridors via our central Charkhi Dadri hub.',
};

export interface CoverageCity {
  id: string;
  name: string;
  state: 'Haryana' | 'Delhi' | 'Rajasthan';
  corridor: string;
  routeWindow: string;
  minOrderInr: number;
  note: string;
  synonyms: readonly string[];
  isCentralHub?: boolean;
  branchInPreparation?: boolean;
}

export const MAJOR_CITIES: readonly CoverageCity[] = [
  {
    id: 'charkhi-dadri',
    name: 'Charkhi Dadri',
    state: 'Haryana',
    corridor: 'Charkhi Dadri Central 24*7 Hub',
    routeWindow: '07:00 AM – 07:00 PM (Lab open 24*7)',
    minOrderInr: 0,
    note: 'Central 24*7 laboratory at 1st Floor, Opp. R.S. Sangwan Hospital, Loharu Road, with daily city & village doorstep routes.',
    synonyms: ['Dadri', 'Charkhi', 'Loharu Road', '127306'],
    isCentralHub: true,
  },
  {
    id: 'delhi',
    name: 'Delhi',
    state: 'Delhi',
    corridor: 'Delhi NCR Extended Route',
    routeWindow: '07:00 AM – 07:00 PM (Scheduled Route)',
    minOrderInr: 1000,
    note: 'Extended home sample collection requests across Delhi NCR for orders of ₹1,000 or more, subject to slot and route confirmation.',
    synonyms: ['New Delhi', 'Delhi NCR', 'NCR', 'Dwarka', 'Rohini', 'South Delhi', 'West Delhi', 'Najafgarh'],
  },
  {
    id: 'gurugram',
    name: 'Gurugram',
    state: 'Haryana',
    corridor: 'Gurugram – Delhi NCR Corridor',
    routeWindow: '07:00 AM – 07:00 PM (Scheduled Route)',
    minOrderInr: 1000,
    note: 'Doorstep sample collection requests across Gurugram for orders of ₹1,000 or more, subject to slot and route confirmation.',
    synonyms: ['Gurgaon', 'DLF', 'Sohna Road', 'Manesar', 'Palam Vihar'],
  },
  {
    id: 'bhiwani',
    name: 'Bhiwani',
    state: 'Haryana',
    corridor: 'Bhiwani Highway Corridor',
    routeWindow: '07:00 AM – 12:30 PM (Daily Morning & Route Slots)',
    minOrderInr: 1000,
    note: 'Direct highway route from Charkhi Dadri; orders of ₹1,000 or more qualify for home collection requests across Bhiwani.',
    synonyms: ['Bhiwani City', 'Tosham', 'Bawani Khera'],
  },
  {
    id: 'rewari',
    name: 'Rewari',
    state: 'Haryana',
    corridor: 'Rewari – South Haryana Corridor',
    routeWindow: '07:00 AM – 07:00 PM (Scheduled Route)',
    minOrderInr: 1000,
    note: 'Home collection requests available across Rewari & Dharuhera corridor for orders of ₹1,000 or more, subject to route confirmation.',
    synonyms: ['Dharuhera', 'Bawal', 'Kosli'],
  },
  {
    id: 'jhajjar',
    name: 'Jhajjar',
    state: 'Haryana',
    corridor: 'Jhajjar – Bahadurgarh Corridor',
    routeWindow: '07:00 AM – 07:00 PM (Scheduled Route)',
    minOrderInr: 1000,
    note: 'Home sample collection requests across Jhajjar, Beri & Bahadurgarh for orders of ₹1,000 or more, subject to route confirmation.',
    synonyms: ['Bahadurgarh', 'Matanhail', 'Salhawas'],
  },
  {
    id: 'rohtak',
    name: 'Rohtak',
    state: 'Haryana',
    corridor: 'Rohtak Corridor',
    routeWindow: '07:00 AM – 07:00 PM (Scheduled Route)',
    minOrderInr: 1000,
    note: 'Extended doorstep collection requests across Rohtak for orders of ₹1,000 or more, subject to slot and route confirmation.',
    synonyms: ['Kalanaur', 'Meham', 'Sampla'],
  },
  {
    id: 'mahendragarh',
    name: 'Mahendragarh',
    state: 'Haryana',
    corridor: 'Mahendragarh Corridor',
    routeWindow: '07:00 AM – 12:30 PM (Active Home Collection)',
    minOrderInr: 1000,
    note: 'Home sample collection IS active across Mahendragarh town & villages. Smaller local branch lab is currently in preparation (not yet open for in-person lab visits).',
    synonyms: ['Mohindergarh', 'Kanina', 'Satnali'],
    branchInPreparation: true,
  },
  {
    id: 'narnaul',
    name: 'Narnaul',
    state: 'Haryana',
    corridor: 'Narnaul Corridor',
    routeWindow: '07:00 AM – 12:30 PM (Active Home Collection)',
    minOrderInr: 1000,
    note: 'Home sample collection IS active across Narnaul, Ateli & Nangal Chaudhary. Smaller local branch lab is currently in preparation (not yet open for in-person lab visits).',
    synonyms: ['Ateli', 'Nangal Chaudhary', 'Narnaul City'],
    branchInPreparation: true,
  },
  {
    id: 'loharu',
    name: 'Loharu',
    state: 'Haryana',
    corridor: 'Loharu Corridor',
    routeWindow: '07:30 AM – 11:30 AM (Daily Corridor Route)',
    minOrderInr: 1000,
    note: 'Direct Loharu Road corridor from our Charkhi Dadri central hub covering Loharu, Bahal & 38+ feeder villages.',
    synonyms: ['Bahal', 'Loharu Mandi', 'Dhigawa'],
  },
];

export type CorridorId =
  | 'Badhra Tehsil'
  | 'Jhojhu Kalan Sub-Tehsil'
  | 'Bond Kalan Sub-Tehsil'
  | 'Rawaldhi & Bhiwani Corridor'
  | 'Charkhi Dadri Central'
  | 'Loharu Corridor'
  | 'Mahendragarh Corridor'
  | 'Narnaul Corridor';

export interface CatchmentLocation {
  name: string;
  corridor: CorridorId;
  state: 'Haryana' | 'Delhi' | 'Rajasthan';
  distance: string;
  routeTiming: string;
  minOrderInr: number;
  isTown?: boolean;
  branchInPreparation?: boolean;
}

function buildLocations(
  corridor: CorridorId,
  routeTiming: string,
  distance: string,
  minOrderInr: number,
  names: readonly string[],
  options?: { towns?: readonly string[]; branchInPreparation?: boolean },
): CatchmentLocation[] {
  const townSet = new Set(options?.towns ?? []);
  return names.map((name) => ({
    name,
    corridor,
    state: 'Haryana',
    distance,
    routeTiming,
    minOrderInr,
    isTown: townSet.has(name),
    branchInPreparation: options?.branchInPreparation,
  }));
}

export const CATCHMENT_LOCATIONS: readonly CatchmentLocation[] = [
  // 1. Badhra Tehsil (12 preserved feeder locations)
  { name: 'Badhra', corridor: 'Badhra Tehsil', state: 'Haryana', distance: '22 km', routeTiming: '07:30 AM – 10:00 AM', minOrderInr: 0, isTown: true },
  { name: 'Bhandwa', corridor: 'Badhra Tehsil', state: 'Haryana', distance: '24 km', routeTiming: '07:30 AM – 10:00 AM', minOrderInr: 0 },
  { name: 'Berla', corridor: 'Badhra Tehsil', state: 'Haryana', distance: '20 km', routeTiming: '07:30 AM – 10:00 AM', minOrderInr: 0 },
  { name: 'Kari Mod', corridor: 'Badhra Tehsil', state: 'Haryana', distance: '18 km', routeTiming: '07:30 AM – 10:00 AM', minOrderInr: 0 },
  { name: 'Chandwas', corridor: 'Badhra Tehsil', state: 'Haryana', distance: '25 km', routeTiming: '07:30 AM – 10:00 AM', minOrderInr: 0 },
  { name: 'Hansawas Kalan', corridor: 'Badhra Tehsil', state: 'Haryana', distance: '23 km', routeTiming: '07:30 AM – 10:00 AM', minOrderInr: 0 },
  { name: 'Gopi', corridor: 'Badhra Tehsil', state: 'Haryana', distance: '26 km', routeTiming: '07:30 AM – 10:00 AM', minOrderInr: 0 },
  { name: 'Dalawas', corridor: 'Badhra Tehsil', state: 'Haryana', distance: '24 km', routeTiming: '07:30 AM – 10:00 AM', minOrderInr: 0 },
  { name: 'Jhinjhar', corridor: 'Badhra Tehsil', state: 'Haryana', distance: '27 km', routeTiming: '07:30 AM – 10:00 AM', minOrderInr: 0 },
  { name: 'Pichopa Kalan', corridor: 'Badhra Tehsil', state: 'Haryana', distance: '28 km', routeTiming: '07:30 AM – 10:00 AM', minOrderInr: 0 },
  { name: 'Kakroli Hukmi', corridor: 'Badhra Tehsil', state: 'Haryana', distance: '21 km', routeTiming: '07:30 AM – 10:00 AM', minOrderInr: 0 },
  { name: 'Kubja Nagar', corridor: 'Badhra Tehsil', state: 'Haryana', distance: '25 km', routeTiming: '07:30 AM – 10:00 AM', minOrderInr: 0 },

  // 2. Jhojhu Kalan Sub-Tehsil (11 preserved feeder locations)
  { name: 'Jhojhu Kalan', corridor: 'Jhojhu Kalan Sub-Tehsil', state: 'Haryana', distance: '16 km', routeTiming: '07:30 AM – 10:30 AM', minOrderInr: 0, isTown: true },
  { name: 'Jhojhu Khurd', corridor: 'Jhojhu Kalan Sub-Tehsil', state: 'Haryana', distance: '17 km', routeTiming: '07:30 AM – 10:30 AM', minOrderInr: 0 },
  { name: 'Tiwala', corridor: 'Jhojhu Kalan Sub-Tehsil', state: 'Haryana', distance: '14 km', routeTiming: '07:30 AM – 10:30 AM', minOrderInr: 0 },
  { name: 'Atela Khurd', corridor: 'Jhojhu Kalan Sub-Tehsil', state: 'Haryana', distance: '12 km', routeTiming: '07:30 AM – 10:30 AM', minOrderInr: 0 },
  { name: 'Atela Kalan', corridor: 'Jhojhu Kalan Sub-Tehsil', state: 'Haryana', distance: '13 km', routeTiming: '07:30 AM – 10:30 AM', minOrderInr: 0 },
  { name: 'Kadma', corridor: 'Jhojhu Kalan Sub-Tehsil', state: 'Haryana', distance: '20 km', routeTiming: '07:30 AM – 10:30 AM', minOrderInr: 0 },
  { name: 'Chandeni', corridor: 'Jhojhu Kalan Sub-Tehsil', state: 'Haryana', distance: '15 km', routeTiming: '07:30 AM – 10:30 AM', minOrderInr: 0 },
  { name: 'Balrod', corridor: 'Jhojhu Kalan Sub-Tehsil', state: 'Haryana', distance: '18 km', routeTiming: '07:30 AM – 10:30 AM', minOrderInr: 0 },
  { name: 'Mehrana', corridor: 'Jhojhu Kalan Sub-Tehsil', state: 'Haryana', distance: '19 km', routeTiming: '07:30 AM – 10:30 AM', minOrderInr: 0 },
  { name: 'Gudana', corridor: 'Jhojhu Kalan Sub-Tehsil', state: 'Haryana', distance: '17 km', routeTiming: '07:30 AM – 10:30 AM', minOrderInr: 0 },
  { name: 'Neemly', corridor: 'Jhojhu Kalan Sub-Tehsil', state: 'Haryana', distance: '21 km', routeTiming: '07:30 AM – 10:30 AM', minOrderInr: 0 },

  // 3. Bond Kalan Sub-Tehsil (9 preserved feeder locations)
  { name: 'Bond Kalan', corridor: 'Bond Kalan Sub-Tehsil', state: 'Haryana', distance: '18 km', routeTiming: '07:30 AM – 10:30 AM', minOrderInr: 0, isTown: true },
  { name: 'Ranila', corridor: 'Bond Kalan Sub-Tehsil', state: 'Haryana', distance: '20 km', routeTiming: '07:30 AM – 10:30 AM', minOrderInr: 0 },
  { name: 'Sanjarwas', corridor: 'Bond Kalan Sub-Tehsil', state: 'Haryana', distance: '16 km', routeTiming: '07:30 AM – 10:30 AM', minOrderInr: 0 },
  { name: 'Missri', corridor: 'Bond Kalan Sub-Tehsil', state: 'Haryana', distance: '14 km', routeTiming: '07:30 AM – 10:30 AM', minOrderInr: 0 },
  { name: 'Asawari', corridor: 'Bond Kalan Sub-Tehsil', state: 'Haryana', distance: '17 km', routeTiming: '07:30 AM – 10:30 AM', minOrderInr: 0 },
  { name: 'Mankawas', corridor: 'Bond Kalan Sub-Tehsil', state: 'Haryana', distance: '15 km', routeTiming: '07:30 AM – 10:30 AM', minOrderInr: 0 },
  { name: 'Bigowa', corridor: 'Bond Kalan Sub-Tehsil', state: 'Haryana', distance: '17 km', routeTiming: '07:30 AM – 10:30 AM', minOrderInr: 0 },
  { name: 'Fatehgarh', corridor: 'Bond Kalan Sub-Tehsil', state: 'Haryana', distance: '19 km', routeTiming: '07:30 AM – 10:30 AM', minOrderInr: 0 },
  { name: 'Rankoli', corridor: 'Bond Kalan Sub-Tehsil', state: 'Haryana', distance: '21 km', routeTiming: '07:30 AM – 10:30 AM', minOrderInr: 0 },

  // 4. Rawaldhi & Bhiwani Corridor (8 preserved feeder locations)
  { name: 'Rawaldhi', corridor: 'Rawaldhi & Bhiwani Corridor', state: 'Haryana', distance: '6 km', routeTiming: '07:00 AM – 11:00 AM', minOrderInr: 0 },
  { name: 'Imlota', corridor: 'Rawaldhi & Bhiwani Corridor', state: 'Haryana', distance: '10 km', routeTiming: '07:00 AM – 11:00 AM', minOrderInr: 0 },
  { name: 'Morwala', corridor: 'Rawaldhi & Bhiwani Corridor', state: 'Haryana', distance: '12 km', routeTiming: '07:00 AM – 11:00 AM', minOrderInr: 0 },
  { name: 'Mandola', corridor: 'Rawaldhi & Bhiwani Corridor', state: 'Haryana', distance: '14 km', routeTiming: '07:00 AM – 11:00 AM', minOrderInr: 0 },
  { name: 'Balali', corridor: 'Rawaldhi & Bhiwani Corridor', state: 'Haryana', distance: '15 km', routeTiming: '07:00 AM – 11:00 AM', minOrderInr: 0 },
  { name: 'Khatiwas', corridor: 'Rawaldhi & Bhiwani Corridor', state: 'Haryana', distance: '8 km', routeTiming: '07:00 AM – 11:00 AM', minOrderInr: 0 },
  { name: 'Phogat', corridor: 'Rawaldhi & Bhiwani Corridor', state: 'Haryana', distance: '7 km', routeTiming: '07:00 AM – 11:00 AM', minOrderInr: 0 },
  { name: 'Kheri Sanwal', corridor: 'Rawaldhi & Bhiwani Corridor', state: 'Haryana', distance: '9 km', routeTiming: '07:00 AM – 11:00 AM', minOrderInr: 0 },

  // 5. Charkhi Dadri Central (4 preserved central catchment locations)
  { name: 'Charkhi Village', corridor: 'Charkhi Dadri Central', state: 'Haryana', distance: '4 km', routeTiming: '07:00 AM – 11:30 AM', minOrderInr: 0 },
  { name: 'Loharu Road & Civil Hospital Area', corridor: 'Charkhi Dadri Central', state: 'Haryana', distance: '1 km', routeTiming: '07:00 AM – 12:00 PM', minOrderInr: 0 },
  { name: 'Samaspur', corridor: 'Charkhi Dadri Central', state: 'Haryana', distance: '3 km', routeTiming: '07:00 AM – 12:00 PM', minOrderInr: 0 },
  { name: 'Ramnagar Catchment', corridor: 'Charkhi Dadri Central', state: 'Haryana', distance: '2 km', routeTiming: '07:00 AM – 12:00 PM', minOrderInr: 0 },

  // 6. Loharu Corridor (Verified Census 2011 / LGD towns & villages)
  ...buildLocations(
    'Loharu Corridor',
    '07:30 AM – 11:30 AM',
    'Loharu Route',
    1000,
    [
      'Loharu',
      'Bahal',
      'Dhigawa Jattan',
      'Dhigawa Shamiyan',
      'Singhani',
      'Sohansara',
      'Pahari',
      'Sehar',
      'Baralu',
      'Barwas',
      'Gagarwas',
      'Gignow',
      'Gothra',
      'Kushal Pura',
      'Nakipur',
      'Kharkhari',
      'Bisalwas',
      'Budhera',
      'Damkora',
      'Amirwas',
      'Ahmedwas',
      'Bardu Chaina',
      'Bardu Dhirja',
      'Bardu Mughal',
      'Bardu Puran',
      'Basirwas',
      'Bithan',
      'Jhanjhra Hasanpur',
      'Jhanjhra Sheoran',
      'Jhumpa Kalan',
      'Jhumpa Khurd',
      'Kurdal',
      'Patwan',
      'Surpura Kalan',
      'Surpura Khurd',
      'Cheher Kalan',
      'Cheher Khurd',
      'Gopalwas',
      'Hariawas',
    ],
    { towns: ['Loharu', 'Bahal'] },
  ),

  // 7. Mahendragarh Corridor (Verified Census 2011 / LGD towns & villages)
  ...buildLocations(
    'Mahendragarh Corridor',
    '07:00 AM – 12:30 PM',
    'Mahendragarh Route',
    1000,
    [
      'Mahendragarh',
      'Satnali',
      'Kanina',
      'Buchawas',
      'Dulana',
      'Anawas',
      'Akbarpur Nangal',
      'Bachini',
      'Bairawas',
      'Balana',
      'Bassai',
      'Bawana',
      'Bawania',
      'Beri',
      'Bhalkhi',
      'Bhandor Nichi',
      'Bhandor Unchi',
      'Bhurjat',
      'Budeen',
      'Chamdhera',
      'Chitlang',
      'Deroli Jat',
      'Dewas',
      'Dhadhot',
      'Dholi',
      'Garhi',
      'Jatwas',
      'Baghot',
      'Bewal',
      'Bhojawas',
      'Jhagroli',
      'Pathera',
      'Sigra',
      'Sigri',
      'Barda',
      'Basri',
      'Birsinghwas',
      'Dalanwas',
      'Digrota',
      'Gadarwas',
      'Jarwa',
      'Madhogarh',
      'Nangal Mala',
      'Nanwan',
      'Shyampura',
      'Surehti Jakhar',
      'Surehti Modian',
      'Surehti Pilania',
    ],
    { towns: ['Mahendragarh', 'Satnali', 'Kanina'], branchInPreparation: true },
  ),

  // 8. Narnaul Corridor (Verified Census 2011 / LGD towns & villages)
  ...buildLocations(
    'Narnaul Corridor',
    '07:00 AM – 12:30 PM',
    'Narnaul Route',
    1000,
    [
      'Narnaul',
      'Ateli',
      'Nangal Chaudhary',
      'Nasibpur',
      'Patikara',
      'Hudina',
      'Bachhod',
      'Barkoda',
      'Baproli',
      'Bargaon',
      'Bashirpur',
      'Bayal',
      'Bihali',
      'Budhwal',
      'Dancholi',
      'Deroli Ahir',
      'Dhani Bathotha',
      'Dhanota',
      'Dharson',
      'Dochana',
      'Dohar Kalan',
      'Dohar Khurd',
      'Dublana',
      'Gehli',
      'Ghatasher',
      'Guwani',
      'Hamidpur',
      'Hasanpur',
      'Jadupur',
      'Kanwi',
      'Karoli',
      'Karota',
      'Khanpur',
      'Khatoti Khurd',
      'Khatoti Sultanpur',
      'Khatripur',
      'Khorma',
      'Kojinda',
      'Koriawas',
      'Kultajpur',
      'Mandhana',
      'Mandlana',
      'Mayee',
      'Nangal Katha',
      'Neerpur',
      'Niwaj Nagar',
      'Nuni Aval',
      'Nuni Kalan',
      'Raghunath Pura',
      'Rambas',
      'Antri',
      'Bhushan Kalan',
      'Bhushan Khurd',
      'Chindalia',
    ],
    { towns: ['Narnaul', 'Ateli', 'Nangal Chaudhary'], branchInPreparation: true },
  ),
];

export const CORRIDOR_TABS: readonly { id: 'all' | CorridorId; label: string }[] = [
  { id: 'all', label: 'All Corridors' },
  { id: 'Charkhi Dadri Central', label: 'Dadri Central' },
  { id: 'Badhra Tehsil', label: 'Badhra Tehsil' },
  { id: 'Jhojhu Kalan Sub-Tehsil', label: 'Jhojhu Kalan' },
  { id: 'Bond Kalan Sub-Tehsil', label: 'Bond Kalan & Ranila' },
  { id: 'Rawaldhi & Bhiwani Corridor', label: 'Rawaldhi & Bhiwani' },
  { id: 'Loharu Corridor', label: 'Loharu Corridor' },
  { id: 'Mahendragarh Corridor', label: 'Mahendragarh Corridor' },
  { id: 'Narnaul Corridor', label: 'Narnaul Corridor' },
];

export interface CoverageCheckResult {
  query: string;
  matched: boolean;
  kind: 'none' | 'hub' | 'city' | 'village' | 'state' | 'unlisted';
  type: 'none' | 'hub' | 'city' | 'village' | 'state' | 'unlisted';
  label: string;
  corridor: string;
  state: 'Haryana' | 'Delhi' | 'Rajasthan' | 'Outstation';
  routeWindow: string;
  minOrderInr: number;
  meetsMinimum: boolean | null;
  remainingInr: number;
  isOutstation: boolean;
  branchNotice: BranchExpansionNotice | null;
  guidance: string;
  matchedCity?: CoverageCity;
  matchedLocations: CatchmentLocation[];
  whatsappMessage: string;
}

const STATE_SYNONYMS: Record<string, 'Haryana' | 'Delhi' | 'Rajasthan'> = {
  haryana: 'Haryana',
  hr: 'Haryana',
  delhi: 'Delhi',
  'new delhi': 'Delhi',
  ncr: 'Delhi',
  'delhi ncr': 'Delhi',
  dl: 'Delhi',
  rajasthan: 'Rajasthan',
  rj: 'Rajasthan',
  jaipur: 'Rajasthan',
  jhunjhunu: 'Rajasthan',
  alwar: 'Rajasthan',
  bhiwadi: 'Rajasthan',
  neemrana: 'Rajasthan',
  chirawa: 'Rajasthan',
  pilani: 'Rajasthan',
  bhadra: 'Rajasthan',
  rajgarh: 'Rajasthan',
  sadulpur: 'Rajasthan',
  sikar: 'Rajasthan',
};

function normalizeQuery(input: string): string {
  return input.trim().toLowerCase().replace(/\s+/g, ' ');
}

function evaluateMinimum(minOrderInr: number, subtotalInr?: number): { meetsMinimum: boolean | null; remainingInr: number } {
  if (minOrderInr <= 0) {
    return { meetsMinimum: true, remainingInr: 0 };
  }
  if (subtotalInr === undefined || Number.isNaN(subtotalInr)) {
    return { meetsMinimum: null, remainingInr: minOrderInr };
  }
  return {
    meetsMinimum: subtotalInr >= minOrderInr,
    remainingInr: Math.max(0, minOrderInr - subtotalInr),
  };
}

function isBranchPreparationMatch(corridorOrName: string): boolean {
  const lower = corridorOrName.toLowerCase();
  return lower.includes('mahendragarh') || lower.includes('narnaul');
}

export function checkCoverageMatch(query: string, subtotalInr?: number): CoverageCheckResult {
  const trimmed = query.trim();
  const normalized = normalizeQuery(trimmed);

  if (!normalized) {
    return {
      query: trimmed,
      matched: false,
      kind: 'none',
      type: 'none',
      label: CENTRAL_LAB_HUB.locality,
      corridor: 'Charkhi Dadri Central 24*7 Hub',
      state: 'Haryana',
      routeWindow: CENTRAL_LAB_HUB.homeCollectionHours,
      minOrderInr: 0,
      meetsMinimum: true,
      remainingInr: 0,
      isOutstation: false,
      branchNotice: null,
      guidance: `Central 24*7 laboratory at ${CENTRAL_LAB_HUB.address}. Enter a city, town, village, or state (Haryana, Delhi, Rajasthan) to check collection availability.`,
      matchedLocations: [],
      whatsappMessage: `Hello ${CENTRAL_LAB_HUB.name}, I would like to check home sample collection availability.`,
    };
  }

  // 1. Check exact city name match in MAJOR_CITIES, then exact location match in CATCHMENT_LOCATIONS,
  //    then exact city synonym match (so towns like Satnali/Bahal/Ateli resolve to themselves, while Gurgaon -> Gurugram).
  const cityNameExact = MAJOR_CITIES.find((city) => normalizeQuery(city.name) === normalized);
  const exactLocation = CATCHMENT_LOCATIONS.find((loc) => normalizeQuery(loc.name) === normalized);
  const citySynonymExact = MAJOR_CITIES.find((city) =>
    city.synonyms.some((syn) => normalizeQuery(syn) === normalized),
  );
  const matchingLocations = CATCHMENT_LOCATIONS.filter(
    (loc) =>
      normalizeQuery(loc.name).includes(normalized) ||
      normalizeQuery(loc.corridor).includes(normalized),
  );
  const cityPartial =
    cityNameExact ??
    (exactLocation ? undefined : citySynonymExact) ??
    (normalized.length >= 3
      ? MAJOR_CITIES.find(
          (city) =>
            normalizeQuery(city.name).includes(normalized) ||
            normalized.includes(normalizeQuery(city.name)) ||
            city.synonyms.some((syn) => normalizeQuery(syn).includes(normalized) || normalized.includes(normalizeQuery(syn))),
        )
      : undefined);

  const cityExact = cityNameExact ?? (exactLocation ? undefined : citySynonymExact);
  const primaryLocation = exactLocation ?? (cityExact ? undefined : matchingLocations[0]);

  if (cityExact || (cityPartial && !exactLocation && matchingLocations.length === 0)) {
    const city = cityExact ?? cityPartial!;
    const isHub = Boolean(city.isCentralHub);
    const { meetsMinimum, remainingInr } = evaluateMinimum(city.minOrderInr, subtotalInr);
    const branchNotice = city.branchInPreparation || isBranchPreparationMatch(city.name) ? BRANCH_EXPANSION_NOTICE : null;
    const minGuidance =
      city.minOrderInr > 0
        ? meetsMinimum === true
          ? `Your current request meets the ₹${city.minOrderInr.toLocaleString('en-IN')}+ threshold for outstation home sample collection.`
          : meetsMinimum === false
            ? `Add ₹${remainingInr.toLocaleString('en-IN')} more to reach the ₹${city.minOrderInr.toLocaleString('en-IN')}+ threshold for extended home collection in ${city.name}.`
            : `Extended home collection in ${city.name} (${city.state}) is available for test orders of ₹${city.minOrderInr.toLocaleString('en-IN')} or more, subject to slot and route confirmation.`
        : 'All local Charkhi Dadri & immediate feeder routes qualify without an outstation minimum.';

    return {
      query: trimmed,
      matched: true,
      kind: isHub ? 'hub' : 'city',
      type: isHub ? 'hub' : 'city',
      label: city.name,
      corridor: city.corridor,
      state: city.state,
      routeWindow: city.routeWindow,
      minOrderInr: city.minOrderInr,
      meetsMinimum,
      remainingInr,
      isOutstation: !isHub,
      branchNotice,
      guidance: `${city.note} ${minGuidance}`,
      matchedCity: city,
      matchedLocations: matchingLocations,
      whatsappMessage: `Hello ${CENTRAL_LAB_HUB.name}, I would like to request home sample collection in ${city.name} (${city.corridor}). Please confirm available slots.`,
    };
  }

  if (primaryLocation) {
    const { meetsMinimum, remainingInr } = evaluateMinimum(primaryLocation.minOrderInr, subtotalInr);
    const branchNotice =
      primaryLocation.branchInPreparation || isBranchPreparationMatch(primaryLocation.corridor)
        ? BRANCH_EXPANSION_NOTICE
        : null;
    const isOutstation = primaryLocation.minOrderInr > 0;
    const minGuidance = isOutstation
      ? meetsMinimum === true
        ? `Your selected tests meet the ₹${primaryLocation.minOrderInr.toLocaleString('en-IN')}+ threshold for ${primaryLocation.corridor}.`
        : meetsMinimum === false
          ? `Orders of ₹${primaryLocation.minOrderInr.toLocaleString('en-IN')}+ qualify for ${primaryLocation.corridor} home collection (₹${remainingInr.toLocaleString('en-IN')} remaining).`
          : `Orders of ₹${primaryLocation.minOrderInr.toLocaleString('en-IN')}+ qualify for home sample collection in ${primaryLocation.name} (${primaryLocation.corridor}), subject to slot and route confirmation.`
      : `Daily doorstep collection route from our Charkhi Dadri central hub (${primaryLocation.distance}).`;

    return {
      query: trimmed,
      matched: true,
      kind: 'village',
      type: 'village',
      label: primaryLocation.name,
      corridor: primaryLocation.corridor,
      state: primaryLocation.state,
      routeWindow: primaryLocation.routeTiming,
      minOrderInr: primaryLocation.minOrderInr,
      meetsMinimum,
      remainingInr,
      isOutstation,
      branchNotice,
      guidance: minGuidance,
      matchedLocations: matchingLocations,
      whatsappMessage: `Hello ${CENTRAL_LAB_HUB.name}, I would like to request home sample collection in ${primaryLocation.name} (${primaryLocation.corridor}). Please confirm available slots.`,
    };
  }

  // 3. Check state / region level match (Haryana, Delhi, Rajasthan)
  const matchedState =
    STATE_SYNONYMS[normalized] ??
    (normalized.length >= 3
      ? OUTSTATION_COLLECTION_POLICY.states.find((state) => normalizeQuery(state).includes(normalized))
      : undefined);

  if (matchedState) {
    const minOrderInr = OUTSTATION_COLLECTION_POLICY.minimumOrderInr;
    const { meetsMinimum, remainingInr } = evaluateMinimum(minOrderInr, subtotalInr);
    const minGuidance =
      meetsMinimum === true
        ? `Your current request meets the ₹${minOrderInr.toLocaleString('en-IN')}+ minimum for ${matchedState} home collection.`
        : meetsMinimum === false
          ? `Add ₹${remainingInr.toLocaleString('en-IN')} more to reach the ₹${minOrderInr.toLocaleString('en-IN')}+ threshold for ${matchedState} home sample collection.`
          : OUTSTATION_COLLECTION_POLICY.note;

    return {
      query: trimmed,
      matched: true,
      kind: 'state',
      type: 'state',
      label: matchedState,
      corridor: `${matchedState} Extended Service Area`,
      state: matchedState,
      routeWindow: CENTRAL_LAB_HUB.homeCollectionHours,
      minOrderInr,
      meetsMinimum,
      remainingInr,
      isOutstation: true,
      branchNotice: null,
      guidance: minGuidance,
      matchedLocations: [],
      whatsappMessage: `Hello ${CENTRAL_LAB_HUB.name}, I would like to check home sample collection slots in ${matchedState} (orders ₹1,000+).`,
    };
  }

  // 4. Unlisted locality fallback (honest guidance referencing ₹1,000+ Haryana/Delhi/Rajasthan policy)
  const minOrderInr = OUTSTATION_COLLECTION_POLICY.minimumOrderInr;
  const { meetsMinimum, remainingInr } = evaluateMinimum(minOrderInr, subtotalInr);
  return {
    query: trimmed,
    matched: false,
    kind: 'unlisted',
    type: 'unlisted',
    label: 'Not listed by name',
    corridor: 'Route confirmation required',
    state: 'Outstation',
    routeWindow: `${CENTRAL_LAB_HUB.homeCollectionHours} (Route confirmation required)`,
    minOrderInr,
    meetsMinimum,
    remainingInr,
    isOutstation: true,
    branchNotice: null,
    guidance:
      'Not listed by name — available across Haryana, Delhi & Rajasthan on ₹1,000+ orders; confirm your locality on WhatsApp.',
    matchedLocations: [],
    whatsappMessage: `Hello ${CENTRAL_LAB_HUB.name}, I would like to check if home sample collection is available in ${trimmed}.`,
  };
}
