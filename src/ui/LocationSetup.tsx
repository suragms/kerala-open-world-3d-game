import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BusFront,
  Building2,
  Check,
  Compass,
  Hammer,
  Home,
  IndianRupee,
  Keyboard,
  KeyRound,
  MapPin,
  Plane,
  ScrollText,
  Search,
  ShoppingBag,
  Sparkles,
  Store,
  Target,
  TrainFront,
  Trees,
  Trophy,
  Wallet,
} from "lucide-react";
import type { Geography, Place, Region, Settings } from "../types";
import { haversine, placesInRegion } from "../data/geography";
import { DistrictMap } from "./Map";
import { DistrictPreview } from "./DistrictPreview";
import { Playground } from "./Playground";
import {
  buildCost,
  buildOnLand,
  buyProperty,
  formatLakhs,
  formatRupees,
  GARAGE,
  listingsFor,
  neighboursFor,
  purchaseBreakdown,
  readHub,
  resellProperty,
  resaleValue,
  shopsFor,
  writeHub,
  type HubState,
  type Listing,
  type OwnedProperty,
} from "../game/hub";

const tabs = [
  { id: "arrival", label: "Arrival" },
  { id: "play", label: "Playground" },
  { id: "garage", label: "Garage" },
  { id: "property", label: "Property" },
  { id: "shops", label: "Shops" },
] as const;

type TabId = (typeof tabs)[number]["id"];

const keyLabel = (code: string) =>
  code
    .replace(/^Key/, "")
    .replace(/^Digit/, "")
    .replace(/^Arrow/, "\u2191 ")
    .replace(/^Shift(Left|Right)$/, "Shift")
    .replace(/^Control(Left|Right)$/, "Ctrl")
    .replace(/^Escape$/, "Esc");

export function LocationSetup({
  geography,
  district,
  selectedRegion,
  startPlace,
  locationQuery,
  ml,
  settings,
  onDistrictChange,
  onLocationQueryChange,
  onPlaceChange,
  onBack,
  onStart,
}: {
  geography: Geography;
  district: string;
  selectedRegion: Region;
  startPlace: Place | null;
  locationQuery: string;
  ml: boolean;
  settings: Settings;
  onDistrictChange: (id: string) => void;
  onLocationQueryChange: (query: string) => void;
  onPlaceChange: (place: Place | null) => void;
  onBack: () => void;
  onStart: (place?: Place) => void;
}) {
  const [tab, setTab] = useState<TabId>("arrival");
  const [hub, setHub] = useState<HubState>(readHub);
  const [note, setNote] = useState("");
  const [shopFilter, setShopFilter] = useState("All");

  const localStarts = [
    {
      id: `landmark-${district}`,
      name: selectedRegion.landmark,
      lat: selectedRegion.lat,
      lon: selectedRegion.lon,
      district,
      kind: "landmark" as const,
      source: selectedRegion.source,
    },
    ...geography.places.filter(
      (place) => place.district === selectedRegion.id && place.tile,
    ),
    ...placesInRegion(geography.places, selectedRegion).filter(
      (place) => place.kind !== "landmark" && !place.tile,
    ),
  ]
    .filter((place) => place.name.toLowerCase().includes(locationQuery.toLowerCase()))
    .slice(0, 12);

  const activePlace = startPlace ?? localStarts[0];
  const hasExplicitPlace = Boolean(startPlace);
  const listings = useMemo(() => listingsFor(selectedRegion), [selectedRegion]);
  const districtPlaces = useMemo(
    () => geography.places.filter((place) => place.district === selectedRegion.id),
    [geography.places, selectedRegion],
  );
  const playablePlaces = useMemo(
    () => districtPlaces.filter((place) => Boolean(place.tile)),
    [districtPlaces],
  );
  const shops = useMemo(
    () => shopsFor(selectedRegion, playablePlaces),
    [selectedRegion, playablePlaces],
  );
  const neighbours = useMemo(() => neighboursFor(selectedRegion), [selectedRegion]);
  const shopCategories = ["All", ...new Set(shops.map((shop) => shop.category))];
  // The town-centre stand is the one nearest this district's own origin, not the
  // first in the register (which can sit in another town, e.g. the airport feeder).
  const busStand = geography.busStations
    .filter((station) => station.district === selectedRegion.id && station.tile)
    .sort(
      (a, b) =>
        haversine(a.coordinate, selectedRegion.origin) -
        haversine(b.coordinate, selectedRegion.origin),
    )[0];
  const railway = districtPlaces.find((place) => place.kind === "station" && place.tile);
  const airport = districtPlaces.find((place) => place.kind === "airport" && place.tile);
  const busStandPlace: Place | undefined = busStand
    ? {
        id: busStand.id,
        name: busStand.name,
        localName: busStand.localName,
        district: busStand.district,
        lat: busStand.coordinate[1],
        lon: busStand.coordinate[0],
        kind: "bus_station",
        source: busStand.source,
        tile: busStand.tile,
      }
    : undefined;

  const commit = (next: HubState, message: string) => {
    writeHub(next);
    setHub(next);
    setNote(message);
  };

  const changeDistrict = (id: string) => {
    onDistrictChange(id);
    onPlaceChange(null);
    onLocationQueryChange("");
    setNote("");
    setShopFilter("All");
  };

  const shortcuts = [
    {
      id: "landmark",
      label: "The landmark",
      name: selectedRegion.landmark,
      detail: "Arrive beside the place this district is known for.",
      icon: <Compass size={17} />,
      place: undefined as Place | undefined,
    },
    {
      id: "bus",
      label: "Bus stand",
      name: busStand?.name ?? "No mapped terminal",
      detail: "Walk in at the passenger waiting area and board a service.",
      icon: <BusFront size={17} />,
      place: busStandPlace,
    },
    {
      id: "rail",
      label: "Railway station",
      name: railway?.name ?? "No mapped station",
      detail: "Join the local rail shuttle along the imported alignment.",
      icon: <TrainFront size={17} />,
      place: railway,
    },
    {
      id: "air",
      label: "Airport",
      name: airport?.name ?? "No mapped airport",
      detail: "Start at the terminal apron where a scene exists.",
      icon: <Plane size={17} />,
      place: airport,
    },
  ];

  const controlRows = [
    { label: "Walk / drive", keys: ["ArrowUp", "KeyA", "KeyS", "KeyD"], text: "Arrows or WASD" },
    { label: "Run", keys: [settings.bindings.run], text: "Hold" },
    { label: "Jump", keys: [settings.bindings.jump], text: "On foot" },
    { label: "Interact", keys: [settings.bindings.interact], text: "Doors, bikes, stands" },
    { label: "Camera", keys: [settings.bindings.camera], text: "Cycle the view" },
    { label: "Map", keys: [settings.bindings.map], text: "World map" },
    { label: "Travel", keys: [settings.bindings.transport], text: "Bus, rail, air" },
    { label: "Pause", keys: [settings.bindings.pause], text: "Menu" },
  ];

  const canAfford = (listing: Listing) => purchaseBreakdown(listing).total <= hub.wallet;
  const ownedIds = new Set(hub.owned.map((item) => item.id));

  return (
    <main className="setup-screen location-screen hub-screen">
      <div className="hub-wrap">
        <header className="hub-hero">
          <div className="hub-hero-copy">
            <button className="text-button back-link" onClick={onBack}>
              <ArrowLeft size={16} /> Back to character
            </button>
            <div className="step-label" aria-label="Setup progress">
              <span className="step-complete">01</span>
              <span className="muted">YOUR CHARACTER</span>
              <i />
              <span className="step-current">02</span>
              <span>YOUR STARTING POINT</span>
            </div>
            <span className="eyebrow">CHOOSE YOUR FIRST HORIZON</span>
            <h1>
              {selectedRegion.town}
              <br />is yours to play.
            </h1>
            <p className="lead">
              Walk the lanes, catch a bus from the stand, drive the ghat road, buy a
              plot, or lose an evening to gully cricket. Pick where the day begins.
            </p>
            <div className="hub-live-chips" aria-label="District facts">
              <span>{selectedRegion.biome}</span>
              <span>{selectedRegion.name} district</span>
              <span>
                {selectedRegion.lat.toFixed(3)}° N · {selectedRegion.lon.toFixed(3)}° E
              </span>
            </div>
          </div>
          <div className="hub-start">
            <label className="field-label" htmlFor="district">
              YOUR STARTING DISTRICT
            </label>
            <div className="district-select">
              <MapPin size={19} aria-hidden="true" />
              <select
                id="district"
                aria-label="Starting district"
                value={district}
                onChange={(event) => changeDistrict(event.target.value)}
              >
                {geography.regions.map((region) => (
                  <option key={region.id} value={region.id}>
                    {region.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="hub-brief" aria-live="polite">
              <span className="eyebrow">SELECTED DISTRICT</span>
              <h2>{selectedRegion.town}</h2>
              <p>{selectedRegion.description}</p>
            </div>
            <button
              className="primary wide setup-cta"
              onClick={() => onStart(startPlace ?? undefined)}
            >
              {ml ? "കളി തുടങ്ങാം" : "Start game"}
              <ArrowRight size={19} />
            </button>
            <p className="selection-note">
              <Check size={12} /> Real local roads. Original scenery. A journey of your own.
            </p>
            {hasExplicitPlace && activePlace ? (
              <p className="hub-arrival-note">
                Arriving at <strong>{activePlace.name}</strong>
              </p>
            ) : null}
          </div>
        </header>

        <div className="hub-live">
          <section className="hub-view-card" aria-label="Live district view">
            <div className="hub-card-head">
              <div>
                <span className="eyebrow">LIVE 3D VIEW</span>
                <strong>{selectedRegion.landmark}</strong>
              </div>
              <span className="hub-pill">
                <Sparkles size={13} /> {settings.time} · {settings.weather}
              </span>
            </div>
            <DistrictPreview region={selectedRegion} />
            <div className="hub-view-foot">
              <span>Drag to look around</span>
              <span>Procedural interpretation · fidelity C</span>
            </div>
          </section>

          <aside className="hub-side">
            <section className="hub-card hub-travel" aria-label="Quick travel">
              <div className="hub-card-head">
                <div>
                  <span className="eyebrow">SHORTCUT TO TRAVEL</span>
                  <strong>Skip the walk</strong>
                </div>
                <Compass size={18} />
              </div>
              <div className="hub-shortcuts">
                {shortcuts.map((shortcut) => (
                  <button
                    key={shortcut.id}
                    disabled={shortcut.id !== "landmark" && !shortcut.place}
                    onClick={() => onStart(shortcut.place)}
                    aria-label={`Start at ${shortcut.label.toLowerCase()}: ${shortcut.name}`}
                  >
                    <span className="hub-shortcut-icon">{shortcut.icon}</span>
                    <span>
                      <small>{shortcut.label}</small>
                      <strong>{shortcut.name}</strong>
                      <em>{shortcut.detail}</em>
                    </span>
                    <ArrowRight size={15} />
                  </button>
                ))}
              </div>
            </section>

            <section className="hub-card hub-controls" aria-label="Controls">
              <div className="hub-card-head">
                <div>
                  <span className="eyebrow">HOW TO PLAY</span>
                  <strong>Controls</strong>
                </div>
                <Keyboard size={18} />
              </div>
              <div className="hub-key-rows">
                {controlRows.map((row) => (
                  <div key={row.label}>
                    <span>{row.label}</span>
                    <span className="hub-keys">
                      {row.keys.map((code, index) => (
                        <kbd key={`${row.label}-${index}`}>{keyLabel(code)}</kbd>
                      ))}
                    </span>
                    <small>{row.text}</small>
                  </div>
                ))}
              </div>
              <p className="hub-controls-note">
                Every key can be rebound in Settings. A controller works too.
              </p>
            </section>
          </aside>
        </div>

        <section className="hub-tabs-section" aria-label="District activities">
          <div className="hub-tablist" role="tablist" aria-label="District activities">
            {tabs.map((item) => (
              <button
                key={item.id}
                role="tab"
                id={`hub-tab-${item.id}`}
                aria-selected={tab === item.id}
                aria-controls={`hub-panel-${item.id}`}
                className={tab === item.id ? "active" : ""}
                onClick={() => setTab(item.id)}
              >
                {item.label}
              </button>
            ))}
            <span className="hub-wallet">
              <Wallet size={14} /> {formatLakhs(hub.wallet)}
            </span>
          </div>

          <div className="hub-panel" role="tabpanel" id="hub-panel-arrival" aria-labelledby="hub-tab-arrival" hidden={tab !== "arrival"}>
            <div className="starting-point-heading">
              <div>
                <span className="field-label">FIRST STOP</span>
                <p>{hasExplicitPlace ? "Selected arrival" : "Suggested arrival"}</p>
              </div>
              <span className="starting-point-count">{localStarts.length} nearby</span>
            </div>
            <label className="search-field">
              <Search size={16} aria-hidden="true" />
              <input
                aria-label="Search starting locations"
                value={locationQuery}
                onChange={(event) => onLocationQueryChange(event.target.value)}
                placeholder="Find a starting location…"
              />
            </label>
            <div className="starting-list" aria-label="Starting locations">
              {localStarts.length ? (
                localStarts.map((place, index) => {
                  const active = activePlace?.id === place.id;
                  return (
                    <button
                      className={active ? "active" : ""}
                      key={place.id}
                      aria-pressed={active}
                      onClick={() => onPlaceChange(place)}
                    >
                      <span className="starting-place-icon">
                        <MapPin size={16} aria-hidden="true" />
                      </span>
                      <span className="starting-place-copy">
                        <strong>{place.name}</strong>
                        <small>
                          {place.kind === "landmark"
                            ? index === 0 && !locationQuery
                              ? "LANDMARK ARRIVAL · SUGGESTED"
                              : "LANDMARK ARRIVAL"
                            : place.kind.replaceAll("_", " ")}
                        </small>
                      </span>
                      <span className="radio-ring" aria-hidden="true">
                        {active ? <Check size={12} /> : null}
                      </span>
                    </button>
                  );
                })
              ) : (
                <p className="empty-state">No starting points match. Try the landmark name.</p>
              )}
            </div>
            <p className="hub-hint">
              <Trees size={14} /> Your ride waits beside the arrival point. Look for the
              parked vehicle and press E.
            </p>
          </div>

          <div className="hub-panel" role="tabpanel" id="hub-panel-play" aria-labelledby="hub-tab-play" hidden={tab !== "play"}>
            <Playground
              neighbours={neighbours}
              cricket={hub.cricket}
              football={hub.football}
              onCricket={(runs, won) =>
                commit(
                  {
                    ...hub,
                    cricket: {
                      runs: Math.max(hub.cricket.runs, runs),
                      matches: hub.cricket.matches + 1,
                      wins: hub.cricket.wins + (won ? 1 : 0),
                    },
                  },
                  won
                    ? `You chased down ${runs} in the lane. The neighbours want a rematch.`
                    : `Match finished on ${runs} runs. The neighbours keep the bragging rights.`,
                )
              }
              onFootball={(goals, won) =>
                commit(
                  {
                    ...hub,
                    football: {
                      goals: Math.max(hub.football.goals, goals),
                      matches: hub.football.matches + 1,
                      wins: hub.football.wins + (won ? 1 : 0),
                    },
                  },
                  won
                    ? `${goals} penalties found the net. The shootout is yours.`
                    : `${goals} penalties scored. The keeper takes the evening.`,
                )
              }
            />
          </div>

          <div className="hub-panel" role="tabpanel" id="hub-panel-garage" aria-labelledby="hub-tab-garage" hidden={tab !== "garage"}>
            <div className="hub-panel-head">
              <div>
                <span className="eyebrow">YOUR RIDE</span>
                <h3>Eight ways to leave the house</h3>
                <p>
                  The vehicle you choose is parked beside your arrival point, ready to
                  drive. Rentals are part of the sandbox, not a real booking.
                </p>
              </div>
              <span className="hub-pill">
                <KeyRound size={13} /> {hub.vehicle}
              </span>
            </div>
            <div className="garage-grid">
              {GARAGE.map((entry) => (
                <button
                  key={entry.kind}
                  className={hub.vehicle === entry.kind ? "garage-card active" : "garage-card"}
                  aria-pressed={hub.vehicle === entry.kind}
                  aria-label={`Choose ${entry.name}`}
                  onClick={() =>
                    commit(
                      { ...hub, vehicle: entry.kind },
                      `${entry.name} will be waiting at your arrival point.`,
                    )
                  }
                  style={{ ["--garage-tone" as string]: entry.tone }}
                >
                  <span className="garage-swatch" aria-hidden="true" />
                  <span className="garage-copy">
                    <strong>{entry.name}</strong>
                    <small>{entry.blurb}</small>
                    <span className="garage-stats">
                      <em>{entry.seats} seats</em>
                      <em>{entry.top}</em>
                      <em>{entry.rate}</em>
                    </span>
                  </span>
                  <span className="garage-check" aria-hidden="true">
                    {hub.vehicle === entry.kind ? <Check size={13} /> : null}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="hub-panel" role="tabpanel" id="hub-panel-property" aria-labelledby="hub-tab-property" hidden={tab !== "property"}>
            <div className="hub-panel-head">
              <div>
                <span className="eyebrow">THE SANDBOX REGISTRY</span>
                <h3>Land, houses and shopfronts</h3>
                <p>
                  Buy in {selectedRegion.town} with sandbox rupees. Prices include a
                  6% stamp duty, 2% registration and 1% agent fee, as a real
                  registration would.
                </p>
              </div>
              <span className="hub-pill">
                <Wallet size={13} /> {formatRupees(hub.wallet)}
              </span>
            </div>
            <div className="property-grid">
              {listings.map((listing) => {
                const breakdown = purchaseBreakdown(listing);
                const owned = ownedIds.has(listing.id);
                return (
                  <article className="property-card" key={listing.id}>
                    <div className="property-top">
                      <span className={`property-tag ${listing.kind}`}>
                        {listing.kind === "land" ? <Trees size={12} /> : listing.kind === "house" ? <Home size={12} /> : <Store size={12} />}
                        {listing.kind}
                      </span>
                      <span className="property-survey">Survey {listing.survey}</span>
                    </div>
                    <h4>{listing.name}</h4>
                    <p className="property-locality">{listing.locality}</p>
                    <p className="property-detail">{listing.detail}</p>
                    <dl className="property-facts">
                      <div>
                        <dt>Extent</dt>
                        <dd>{listing.extent}</dd>
                      </div>
                      <div>
                        <dt>Price</dt>
                        <dd>{formatLakhs(listing.price)}</dd>
                      </div>
                      <div>
                        <dt>With duties</dt>
                        <dd>{formatLakhs(breakdown.total)}</dd>
                      </div>
                    </dl>
                    <ul className="property-features">
                      {listing.features.map((feature) => (
                        <li key={feature}>
                          <Check size={11} /> {feature}
                        </li>
                      ))}
                    </ul>
                    <div className="property-action">
                      <span>
                        <IndianRupee size={12} /> Stamp duty {formatRupees(breakdown.stampDuty)} ·
                        registration {formatRupees(breakdown.registration)}
                      </span>
                      <button
                        className={owned ? "" : "primary"}
                        disabled={owned || !canAfford(listing)}
                        aria-label={owned ? `${listing.name} is already yours` : `Buy ${listing.name}`}
                        onClick={() => {
                          const result = buyProperty(hub, listing);
                          commit(result.hub, result.message);
                        }}
                      >
                        {owned ? (
                          <>
                            <Check size={13} /> Registered
                          </>
                        ) : canAfford(listing) ? (
                          "Buy"
                        ) : (
                          "Not enough"
                        )}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
            <div className="portfolio">
              <div className="hub-card-head">
                <div>
                  <span className="eyebrow">YOUR PORTFOLIO</span>
                  <strong>{hub.owned.length} registered properties</strong>
                </div>
                <ScrollText size={18} />
              </div>
              {hub.owned.length ? (
                <div className="portfolio-list">
                  {hub.owned.map((owned: OwnedProperty) => (
                    <div className="portfolio-row" key={owned.id}>
                      <span className="portfolio-icon">
                        {owned.kind === "land" ? <Trees size={16} /> : owned.kind === "house" ? <Home size={16} /> : <Building2 size={16} />}
                      </span>
                      <span className="portfolio-copy">
                        <strong>{owned.name}</strong>
                        <small>
                          {owned.kind} · {formatLakhs(owned.price)} ·{" "}
                          {owned.built ? "building finished" : "vacant land"} ·{" "}
                          {new Date(owned.boughtAt).toLocaleDateString()}
                        </small>
                      </span>
                      {owned.kind === "land" && !owned.built ? (
                        <button
                          disabled={buildCost(owned) > hub.wallet}
                          onClick={() => {
                            const result = buildOnLand(hub, owned);
                            commit(result.hub, result.message);
                          }}
                        >
                          <Hammer size={13} /> Build · {formatLakhs(buildCost(owned))}
                        </button>
                      ) : null}
                      <button
                        onClick={() => {
                          const result = resellProperty(hub, owned);
                          commit(result.hub, result.message);
                        }}
                      >
                        Resell · {formatLakhs(resaleValue(owned))}
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="hub-hint">
                  <ScrollText size={14} /> Nothing registered yet. A plot is the
                  cheapest way in, and a house is the fastest way to feel settled.
                </p>
              )}
            </div>
          </div>

          <div className="hub-panel" role="tabpanel" id="hub-panel-shops" aria-labelledby="hub-tab-shops" hidden={tab !== "shops"}>
            <div className="hub-panel-head">
              <div>
                <span className="eyebrow">TOWN SERVICES · SIMULATED</span>
                <h3>Shops, malls and errands</h3>
                <p>
                  Walk into the bus stand road and the market street in {selectedRegion.town}.
                  A shop with an imported frontage — a mall or a mobility hub — drops you
                  straight onto it; everything else starts you at the town centre. Add
                  errands to your list as you go.
                </p>
              </div>
              <span className="hub-pill">
                <ShoppingBag size={13} /> {hub.errands.length} on your list
              </span>
            </div>
            <div className="shop-filters" role="group" aria-label="Shop categories">
              {shopCategories.map((category) => (
                <button
                  key={category}
                  aria-pressed={shopFilter === category}
                  className={shopFilter === category ? "active" : ""}
                  onClick={() => setShopFilter(category)}
                >
                  {category}
                </button>
              ))}
            </div>
            <div className="shop-grid">
              {shops
                .filter((shop) => shopFilter === "All" || shop.category === shopFilter)
                .map((shop) => {
                  const listed = hub.errands.includes(shop.id);
                  const arrival = shop.place ?? busStandPlace;
                  const arrivalLabel = shop.place
                    ? shop.place.name
                    : busStandPlace
                      ? `${busStandPlace.name} · town centre`
                      : `${selectedRegion.landmark} · landmark`;
                  return (
                    <article className="shop-card" key={shop.id}>
                      <span className="shop-icon">
                        {shop.category === "Shopping mall" ? <Building2 size={17} /> : shop.category === "Textiles" ? <ShoppingBag size={17} /> : <Store size={17} />}
                      </span>
                      <div className="shop-copy">
                        <span className="shop-category">{shop.category}</span>
                        <strong>{shop.name}</strong>
                        <small>{shop.detail}</small>
                        <span className="shop-meta">
                          <em>{shop.hours}</em>
                          <em>{shop.band}</em>
                        </span>
                        <span className="shop-arrival">
                          <MapPin size={11} aria-hidden="true" /> Arrive at{" "}
                          <strong>{arrivalLabel}</strong>
                        </span>
                      </div>
                      <button
                        className="shop-add"
                        aria-pressed={listed}
                        aria-label={listed ? `Remove ${shop.name} from your list` : `Add ${shop.name} to your list`}
                        onClick={() =>
                          commit(
                            {
                              ...hub,
                              errands: listed
                                ? hub.errands.filter((id) => id !== shop.id)
                                : [...hub.errands, shop.id],
                            },
                            listed
                              ? `${shop.name} removed from today's list.`
                              : `${shop.name} added to today's list.`,
                          )
                        }
                      >
                        {listed ? <Check size={14} /> : "+"}
                      </button>
                      <button
                        className="shop-visit"
                        aria-label={`Visit ${shop.name} in the world`}
                        onClick={() => onStart(arrival)}
                      >
                        <span>Walk in here</span>
                        <ArrowRight size={14} aria-hidden="true" />
                      </button>
                    </article>
                  );
                })}
            </div>
            {hub.errands.length ? (
              <div className="errands">
                <span className="eyebrow">
                  <ShoppingBag size={13} /> TODAY'S ERRANDS
                </span>
                <p>
                  {shops
                    .filter((shop) => hub.errands.includes(shop.id))
                    .map((shop) => shop.name)
                    .join(" · ")}
                </p>
              </div>
            ) : null}
          </div>

          {note ? (
            <p className="hub-note" role="status">
              <Check size={14} /> {note}
            </p>
          ) : null}
        </section>

        <section className="location-map-stage" aria-label="Kerala district map">
          <div className="stage-title">
            <div>
              <span className="eyebrow">THE STATE IS YOURS TO DISCOVER</span>
              <strong>Choose your first district</strong>
            </div>
            <span className="pill">14 DISTRICTS</span>
          </div>
          <DistrictMap
            boundaries={geography.boundaries}
            regions={geography.regions}
            selected={district}
            onSelect={changeDistrict}
          />
          <div className="map-stage-legend" aria-hidden="true">
            <span>
              <i className="legend-swatch selected" /> Selected district
            </span>
            <span>
              <i className="legend-swatch" /> Other districts
            </span>
          </div>
          <div className="location-map-caption">
            <span className="status-dot" />
            <strong>{selectedRegion.name}</strong>
            <span>
              {selectedRegion.lat.toFixed(4)}° N, {selectedRegion.lon.toFixed(4)}° E
            </span>
          </div>
        </section>

        <footer className="hub-footer">
          <span>
            <Trophy size={13} /> {hub.cricket.wins + hub.football.wins} neighbourhood wins
          </span>
          <span>
            <Target size={13} /> {hub.owned.length} properties registered
          </span>
          <span>
            <Wallet size={13} /> Sandbox ledger · not real currency
          </span>
        </footer>
      </div>
    </main>
  );
}
