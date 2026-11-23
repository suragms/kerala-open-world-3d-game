import type { Place, Region } from "../types";

/** Vehicles the game engine can park at your arrival point and let you drive. */
export type VehicleChoice =
  | "Bicycle"
  | "Scooter"
  | "Auto rickshaw"
  | "Hatchback"
  | "Jeep"
  | "Delivery van"
  | "Tourist van"
  | "Truck";

export interface GarageEntry {
  kind: VehicleChoice;
  name: string;
  blurb: string;
  seats: number;
  top: string;
  rate: string;
  tone: string;
}

export const GARAGE: GarageEntry[] = [
  {
    kind: "Bicycle",
    name: "Coastal cycle",
    blurb: "Quiet lanes, no fuel, the kindest way to see a neighbourhood.",
    seats: 1,
    top: "25 km/h",
    rate: "Free",
    tone: "#087fa3",
  },
  {
    kind: "Scooter",
    name: "Family scooter",
    blurb: "The everyday runabout for school runs and market trips.",
    seats: 2,
    top: "60 km/h",
    rate: "₹110 / day",
    tone: "#b8724b",
  },
  {
    kind: "Auto rickshaw",
    name: "Auto rickshaw",
    blurb: "Three wheels, a monsoon-proof canopy, and room for the shopping.",
    seats: 3,
    top: "55 km/h",
    rate: "₹720 / day",
    tone: "#d9a735",
  },
  {
    kind: "Hatchback",
    name: "Hatchback",
    blurb: "Easy through town traffic and the narrowest of lanes.",
    seats: 5,
    top: "110 km/h",
    rate: "₹1,850 / day",
    tone: "#4c6c5b",
  },
  {
    kind: "Jeep",
    name: "Highland jeep",
    blurb: "Rough plantation tracks, hairpin bends, and no complaints.",
    seats: 5,
    top: "95 km/h",
    rate: "₹2,600 / day",
    tone: "#586f75",
  },
  {
    kind: "Delivery van",
    name: "Delivery van",
    blurb: "Load the parcels and learn the wholesale streets.",
    seats: 3,
    top: "90 km/h",
    rate: "₹2,200 / day",
    tone: "#9c865a",
  },
  {
    kind: "Tourist van",
    name: "Tourist van",
    blurb: "Carry the whole family, the luggage, and the picnic.",
    seats: 9,
    top: "85 km/h",
    rate: "₹3,400 / day",
    tone: "#c6b989",
  },
  {
    kind: "Truck",
    name: "Lorry",
    blurb: "Slow, heavy, and the real backbone of the state's roads.",
    seats: 3,
    top: "70 km/h",
    rate: "₹4,100 / day",
    tone: "#bbb4a0",
  },
];

export const garageEntry = (kind: string) =>
  GARAGE.find((entry) => entry.kind === kind) ?? GARAGE[0];

export type PropertyKind = "land" | "house" | "shop";

export interface Listing {
  id: string;
  district: string;
  kind: PropertyKind;
  name: string;
  locality: string;
  survey: string;
  extent: string;
  price: number;
  detail: string;
  features: string[];
}

export interface OwnedProperty {
  id: string;
  district: string;
  name: string;
  kind: PropertyKind;
  price: number;
  boughtAt: string;
  built: boolean;
}

export interface GameRecord {
  runs: number;
  matches: number;
  wins: number;
}

export interface HubState {
  wallet: number;
  vehicle: VehicleChoice;
  owned: OwnedProperty[];
  cricket: GameRecord;
  football: { goals: number; matches: number; wins: number };
  errands: string[];
}

const STORAGE_KEY = "kow.hub.v1";
export const STARTING_WALLET = 12500000;

export function defaultHub(): HubState {
  return {
    wallet: STARTING_WALLET,
    vehicle: "Jeep",
    owned: [],
    cricket: { runs: 0, matches: 0, wins: 0 },
    football: { goals: 0, matches: 0, wins: 0 },
    errands: [],
  };
}

const seeded = (seed: number) => {
  let state = seed | 0 || 1;
  return () => {
    state = (state * 1664525 + 1013904223) | 0;
    return (state >>> 0) / 4294967296;
  };
};

const hash = (text: string) => {
  let value = 2166136261;
  for (let i = 0; i < text.length; i++) {
    value ^= text.charCodeAt(i);
    value = Math.imul(value, 16777619);
  }
  return value >>> 0;
};

const LAND_NAMES = [
  "Paddy-edge plot",
  "Canal-side plot",
  "Jackfruit grove plot",
  "Hill-view plot",
  "Rubber-stand plot",
  "Temple-road plot",
  "Coconut grove plot",
  "Plantation corner plot",
];
const HOUSE_NAMES = [
  "Terrace house",
  "Laterite cottage",
  "Compound house",
  "Tharavad house",
  "Garden-front house",
];
const SHOP_NAMES = [
  "Corner provisions store",
  "Handloom and textile shop",
  "Tea and bakery shop",
  "Hardware and paint shop",
];

export function listingsFor(region: Region): Listing[] {
  const rng = seeded(hash(region.id) + 977);
  const ratePerCent = 48000 + Math.floor(rng() * 11) * 9500;
  const land: Listing[] = Array.from({ length: 3 }, (_, index) => {
    const cents = 3 + Math.floor(rng() * 12);
    const price = cents * ratePerCent;
    const name = LAND_NAMES[(hash(region.id) + index * 3) % LAND_NAMES.length];
    return {
      id: `${region.id}-land-${index}`,
      district: region.id,
      kind: "land",
      name,
      locality: `${region.town} · ${["north ward", "east ward", "panchayat road"][index]}`,
      survey: `${120 + Math.floor(rng() * 780)}/${index + 1}A`,
      extent: `${cents} cents`,
      price,
      detail:
        "Dry land with road frontage and a surveyed boundary. Electricity and piped water reach the ward.",
      features: ["Road frontage", "Surveyed boundary", "Water connection nearby"],
    };
  });
  const housePrice = (lakh: number) => Math.round(lakh * 100000);
  const houses: Listing[] = Array.from({ length: 2 }, (_, index) => {
    const lakh = 32 + Math.floor(rng() * 8) * 7 + index * 6;
    return {
      id: `${region.id}-house-${index}`,
      district: region.id,
      kind: "house",
      name: HOUSE_NAMES[(hash(region.id) + index) % HOUSE_NAMES.length],
      locality: `${region.town} · ${["town centre", "temple road"][index]}`,
      survey: `${310 + Math.floor(rng() * 600)}/${index + 4}`,
      extent: `${3 + Math.floor(rng() * 4)} cents · built up`,
      price: housePrice(lakh),
      detail:
        "Three bedrooms, a workable kitchen, and a small compound with room for a coconut palm.",
      features: ["3 bedrooms", "Terrace and rain shelter", "Compound wall"],
    };
  });
  const shops: Listing[] = Array.from({ length: 2 }, (_, index) => {
    const lakh = 38 + Math.floor(rng() * 9) * 11;
    return {
      id: `${region.id}-shop-${index}`,
      district: region.id,
      kind: "shop",
      name: SHOP_NAMES[(hash(region.id) + index + 2) % SHOP_NAMES.length],
      locality: `${region.town} · ${["market street", "bus stand road"][index]}`,
      survey: `${77 + Math.floor(rng() * 400)}/${index + 7}`,
      extent: `${Math.round(320 + rng() * 620)} sq ft · shop front`,
      price: housePrice(lakh),
      detail:
        "A running counter, storage at the back, and steady footfall from the bus stand road.",
      features: ["Bus stand footfall", "Storage room", "Three-phase power"],
    };
  });
  return [...land, ...houses, ...shops];
}

export function purchaseBreakdown(listing: Listing) {
  const stampDuty = Math.round(listing.price * 0.06);
  const registration = Math.round(listing.price * 0.02);
  const agent = Math.round(listing.price * 0.01);
  return {
    base: listing.price,
    stampDuty,
    registration,
    agent,
    total: listing.price + stampDuty + registration + agent,
  };
}

export function buildCost(listing: OwnedProperty) {
  return listing.kind === "land" ? 2200000 + (hash(listing.id) % 9) * 180000 : 0;
}

export function resaleValue(owned: OwnedProperty) {
  const base = Math.round(owned.price * 1.08);
  return owned.built ? base + 1800000 : base;
}

export const formatRupees = (value: number) => {
  const rounded = Math.max(0, Math.round(value));
  const text = rounded.toString();
  if (text.length <= 3) return `₹${text}`;
  const last = text.slice(-3);
  const rest = text.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
  return `₹${rest},${last}`;
};

export const formatLakhs = (value: number) =>
  value >= 10000000
    ? `₹${(value / 10000000).toFixed(2)} crore`
    : `₹${(value / 100000).toFixed(1)} lakh`;

export function readHub(): HubState {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    return sanitizeHub(raw);
  } catch {
    return defaultHub();
  }
}

export function sanitizeHub(value: unknown): HubState {
  const result = defaultHub();
  if (!value || typeof value !== "object" || Array.isArray(value)) return result;
  const saved = value as Record<string, unknown>;
  if (typeof saved.wallet === "number" && Number.isFinite(saved.wallet))
    result.wallet = Math.max(0, Math.min(9e12, Math.round(saved.wallet)));
  if (GARAGE.some((entry) => entry.kind === saved.vehicle))
    result.vehicle = saved.vehicle as VehicleChoice;
  if (Array.isArray(saved.owned))
    result.owned = saved.owned
      .filter(
        (item): item is OwnedProperty =>
          Boolean(item) &&
          typeof item === "object" &&
          typeof (item as OwnedProperty).id === "string" &&
          typeof (item as OwnedProperty).name === "string" &&
          ["land", "house", "shop"].includes((item as OwnedProperty).kind) &&
          Number.isFinite((item as OwnedProperty).price),
      )
      .slice(0, 60)
      .map((item) => ({
        id: item.id,
        district: String(item.district ?? ""),
        name: item.name,
        kind: item.kind,
        price: Math.max(0, item.price),
        boughtAt: String(item.boughtAt ?? new Date().toISOString()),
        built: Boolean(item.built),
      }));
  const record = (input: unknown, goalKey: "runs" | "goals") => {
    const fallback = { [goalKey]: 0, matches: 0, wins: 0 } as Record<string, number>;
    if (!input || typeof input !== "object") return fallback;
    const item = input as Record<string, unknown>;
    for (const key of Object.keys(fallback))
      if (typeof item[key] === "number" && Number.isFinite(item[key]))
        fallback[key] = Math.max(0, Math.round(item[key] as number));
    return fallback;
  };
  const cricket = record(saved.cricket, "runs");
  const football = record(saved.football, "goals");
  result.cricket = { runs: cricket.runs, matches: cricket.matches, wins: cricket.wins };
  result.football = { goals: football.goals, matches: football.matches, wins: football.wins };
  if (Array.isArray(saved.errands))
    result.errands = saved.errands.filter((item): item is string => typeof item === "string").slice(0, 40);
  return result;
}

export function writeHub(state: HubState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* The sandbox ledger is optional; storage can be blocked. */
  }
}

export interface BuyResult {
  ok: boolean;
  hub: HubState;
  message: string;
}

export function buyProperty(hub: HubState, listing: Listing): BuyResult {
  if (hub.owned.some((item) => item.id === listing.id))
    return { ok: false, hub, message: "That property is already in your name." };
  const cost = purchaseBreakdown(listing).total;
  if (cost > hub.wallet)
    return {
      ok: false,
      hub,
      message: `You need ${formatRupees(cost - hub.wallet)} more for stamp duty and registration.`,
    };
  const next: HubState = {
    ...hub,
    wallet: hub.wallet - cost,
    owned: [
      {
        id: listing.id,
        district: listing.district,
        name: listing.name,
        kind: listing.kind,
        price: listing.price,
        boughtAt: new Date().toISOString(),
        built: listing.kind !== "land",
      },
      ...hub.owned,
    ],
  };
  writeHub(next);
  return {
    ok: true,
    hub: next,
    message: `${listing.name} is registered in your name. ${formatRupees(cost)} paid including stamp duty.`,
  };
}

export function resellProperty(hub: HubState, owned: OwnedProperty): BuyResult {
  const value = resaleValue(owned);
  const next: HubState = {
    ...hub,
    wallet: hub.wallet + value,
    owned: hub.owned.filter((item) => item.id !== owned.id),
  };
  writeHub(next);
  return {
    ok: true,
    hub: next,
    message: `Sold ${owned.name} for ${formatRupees(value)}. The registry entry is closed.`,
  };
}

export function buildOnLand(hub: HubState, owned: OwnedProperty): BuyResult {
  const cost = buildCost(owned);
  if (owned.kind !== "land")
    return { ok: false, hub, message: "This property already has a building on it." };
  if (owned.built)
    return { ok: false, hub, message: "The house here is finished and ready to live in." };
  if (cost > hub.wallet)
    return {
      ok: false,
      hub,
      message: `The builder needs ${formatRupees(cost - hub.wallet)} more to start.`,
    };
  const next: HubState = {
    ...hub,
    wallet: hub.wallet - cost,
    owned: hub.owned.map((item) =>
      item.id === owned.id ? { ...item, built: true } : item,
    ),
  };
  writeHub(next);
  return {
    ok: true,
    hub: next,
    message: `Construction finished on ${owned.name}. ${formatRupees(cost)} paid to the local builder.`,
  };
}

export const neighboursFor = (region: Region) => {
  const families = ["Menon", "Joseph", "Rasheed", "Nair", "Thomas", "Kurup", "Varghese", "Pillai"];
  const rng = seeded(hash(region.id) + 31);
  const picked = new Set<string>();
  while (picked.size < 3) picked.add(families[Math.floor(rng() * families.length)]);
  return [...picked].map((family) => `the ${family} household`);
};

export interface ShopEntry {
  id: string;
  name: string;
  category: string;
  hours: string;
  detail: string;
  band: string;
  /** A playable imported area (mall, hub, market frontage) this shop opens onto. */
  place?: Place;
}

const SHOP_TYPES: {
  category: string;
  names: string[];
  hours: string;
  detail: string;
  band: string;
  match: RegExp;
  theme?: string;
}[] = [
  {
    category: "Groceries",
    names: ["Anand Stores", "Sree Lakshmi Provisions", "Karshaka Grocery"],
    hours: "7 am – 9 pm",
    detail: "Rice, coconut oil, curry leaves, and a running account book.",
    band: "₹",
    match: /grocery|provision|vegetable|stores/i,
  },
  {
    category: "Market",
    names: ["Town Market", "Vegetable & Fish Market", "Bus Stand Market"],
    hours: "5 am – 1 pm",
    detail: "Banana bunches, fresh fish, and the loudest bargaining in the district.",
    band: "₹",
    match: /market|hub|bus stand/i,
  },
  {
    category: "Textiles",
    names: ["Kasavu Handloom", "Malabar Textiles", "Sree Sarees"],
    hours: "9 am – 8 pm",
    detail: "Set mundu, cotton shirts, and tailoring by the week.",
    band: "₹₹",
    match: /textile|handloom|saree|fabric|tailor/i,
  },
  {
    category: "Spices",
    names: ["Thekkady Spice House", "Pepper & Cardamom Co.", "Kerala Masala Corner"],
    hours: "8 am – 7 pm",
    detail: "Fresh pepper, cardamom, and small packs for the journey home.",
    band: "₹₹",
    match: /spice|masala|pepper|cardamom/i,
  },
  {
    category: "Bakery & chai",
    names: ["Chai & Chips", "Thrissur Bakers", "Nallavan Bakery"],
    hours: "6 am – 10 pm",
    detail: "Hot tea, banana fritters, and the day's news on a plastic stool.",
    band: "₹",
    match: /bakery|tea shop|restaurant|cafe|food court/i,
  },
  {
    category: "Pharmacy",
    names: ["Care Medicals", "Jan Aushadhi Kendra", "Vinayaka Pharmacy"],
    hours: "8 am – 10 pm",
    detail: "Everyday medicines, first aid, and a friendly second opinion.",
    band: "₹₹",
    match: /hospital|medical|pharmacy|clinic|ayurveda/i,
  },
  {
    category: "Hardware",
    names: ["Kerala Hardware", "Cochin Paint & Tools", "Sree Balaji Traders"],
    hours: "9 am – 6 pm",
    detail: "Cement, wire, paint, and a man who knows how to fix it.",
    band: "₹₹",
    match: /hardware|industrial|timber|paint|steel/i,
  },
  {
    category: "Supermarket",
    names: ["Town Supermarket", "FreshMart Daily", "Nila Superstore"],
    hours: "9 am – 10 pm",
    detail: "Aisles, trolleys, and an air-conditioned escape from the afternoon.",
    band: "₹₹",
    match: /supermarket|hypermarket|departmental/i,
  },
  {
    category: "Shopping mall",
    names: ["Central Mall", "Nila Arcade", "Sea Breeze Mall"],
    hours: "10 am – 10 pm",
    detail: "Cinema, food court, and shops for everything you did not know you needed.",
    band: "₹₹₹",
    match: /mall|arcade/i,
    theme: "mall",
  },
];

/**
 * Shop directories for a district. Any entry that can be tied to a playable
 * imported area (a mall frontage, a mobility hub, a market street) carries that
 * place so the page can walk you into the world there.
 */
export function shopsFor(region: Region, places: Place[] = []): ShopEntry[] {
  const rng = seeded(hash(region.id) + 4127);
  const playable = places.filter((place) => Boolean(place.tile));
  return SHOP_TYPES.map((type, index) => {
    const mall = type.theme === "mall";
    const match =
      playable.find((place) => type.theme && place.theme === type.theme) ??
      playable.find((place) => type.match.test(place.name));
    // A mall only claims a name when an imported mall frontage exists; otherwise
    // the district gets an honest town shopping street instead of an invented mall.
    const name = mall
      ? match
        ? match.name
        : "Town shopping street"
      : type.names[Math.floor(rng() * type.names.length)];
    return {
      id: `${region.id}-shop-${index}`,
      name,
      category: mall && !match ? "Shopping street" : type.category,
      hours: type.hours,
      detail: mall && !match
        ? "Cloth shops, chai, and everything the market did not stock, along the bus stand road."
        : type.detail,
      band: type.band,
      place: match,
    };
  });
}
