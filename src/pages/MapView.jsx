// @ts-nocheck
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import MarkerClusterGroup from "react-leaflet-cluster";
import {
  Building2,
  Cross,
  BookOpen,
  Loader2,
  Search,
  LocateFixed,
  ChevronRight,
} from "lucide-react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "react-leaflet-cluster/lib/assets/MarkerCluster.css";
import "react-leaflet-cluster/lib/assets/MarkerCluster.Default.css";
import { useGetTahfizCoordinates } from "@/mutations/useTahfizMutations";
import { useGetGravesCoordinates } from "@/mutations/useGraveMutations";
import { useGetMosqueCoordinates } from "@/mutations/useMosqueMutations";
import { categoryIcon } from "@/components/map/categoryIcon";
import { useLocationContext } from "@/providers/LocationProvider";
import NoDataCardComponent from "@/components/NoDataCardComponent";
import PageLoadingComponent from "@/components/PageLoadingComponent";
import { STATES_MY } from "@/utils/enums";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { translate } from "@/utils/translations";
import { createPageUrl } from "@/utils";
import BackNavigation from "@/components/BackNavigation";
import DirectionButton from "@/components/DirectionButton";
import PageTour, { TourHelpButton } from "@/components/onboarding/PageTour";
import { useIsNarrow } from "@/hooks/useIsNarrow";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

const DEFAULT_ZOOM = 11;
const STATE_ZOOM = 9;

// Approximate centroid of each Malaysian state, used to fly the map there
// when the user picks a state from the filter dropdown.
const STATE_CENTERS = {
  Johor: [1.4854, 103.7618],
  Kedah: [6.1184, 100.3685],
  Kelantan: [5.15, 102.0],
  Melaka: [2.1896, 102.2501],
  "Negeri Sembilan": [2.7258, 101.9424],
  Pahang: [3.8126, 102.3256],
  Perak: [4.5921, 101.0901],
  Perlis: [6.4449, 100.2048],
  "Pulau Pinang": [5.4141, 100.3288],
  Sabah: [5.9788, 116.0753],
  Sarawak: [1.5533, 110.3592],
  Selangor: [3.0738, 101.5183],
  Terengganu: [5.3117, 103.1324],
  "Kuala Lumpur": [3.139, 101.6869],
  Putrajaya: [2.9264, 101.6964],
  Labuan: [5.2831, 115.2308],
};

// Renders nothing — just flies the underlying Leaflet map whenever `target`
// changes (state picker change or the "locate me" button).
function MapFlyTo({ target }) {
  const map = useMap();
  useEffect(() => {
    if (!target) return;
    map.flyTo(target.center, target.zoom, { duration: 1 });
  }, [target, map]);
  return null;
}

// ---- Wide screens (>= 1280px) only: list of the markers already loaded on the map ----
const MARKER_KINDS = {
  mosque: { label: "Mosque", dot: "bg-green-500", page: "MosqueDetailsPage" },
  grave: { label: "Grave", dot: "bg-slate-400", page: "GraveDetails" },
  tahfiz: { label: "Tahfiz", dot: "bg-blue-500", page: "TahfizDetails" },
};
const PANEL_PAGE_SIZE = 50;

const hasCoords = (m) =>
  !isNaN(parseFloat(m.latitude)) && !isNaN(parseFloat(m.longitude));

// Never rendered on phones/tablets. Uses only the data the map already fetched (no extra
// requests); clicking a row flies the map to that marker. Shows name + category + state/org
// only, the same institution info the map popups already show.
function MarkerListPanel({ groups, loading, onFocus }) {
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PANEL_PAGE_SIZE);
  const q = query.trim().toLowerCase();
  const items = Object.entries(groups)
    .flatMap(([kind, list]) =>
      list.filter(hasCoords).map((m) => ({ ...m, kind })),
    )
    .filter((m) => !q || m.name?.toLowerCase().includes(q));

  return (
    <aside className="flex flex-col w-80 2xl:w-96 shrink-0 border-l border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
      <div className="p-3 border-b border-slate-100 dark:border-slate-700">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setLimit(PANEL_PAGE_SIZE);
            }}
            placeholder={translate("Search name...")}
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
          />
        </div>
      </div>
      <div className="flex-1 min-h-0 overflow-y-auto">
        {items.length === 0 ? (
          <div className="flex items-center justify-center py-12 text-sm text-slate-500 dark:text-slate-400">
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              translate("No results found")
            )}
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-700/70">
            {items.slice(0, limit).map((m) => {
              const kind = MARKER_KINDS[m.kind];
              const sub = m.organisation?.name || m.state;
              return (
                <li
                  key={`${m.kind}-${m.id}`}
                  className="flex items-center gap-1 pr-2 transition-colors hover:bg-slate-50 dark:hover:bg-slate-700/50"
                >
                  <button
                    type="button"
                    onClick={() => onFocus(m)}
                    className="flex-1 min-w-0 flex items-start gap-3 pl-4 py-3 text-left"
                  >
                    <span
                      className={`mt-1.5 w-2.5 h-2.5 rounded-full shrink-0 ${kind.dot}`}
                    />
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-slate-800 dark:text-slate-100 truncate">
                        {m.name}
                      </span>
                      <span className="block text-xs text-slate-500 dark:text-slate-400 truncate">
                        {translate(kind.label)}
                        {sub ? ` · ${sub}` : ""}
                      </span>
                    </span>
                  </button>
                  <Link
                    to={`${createPageUrl(kind.page)}?id=${m.id}`}
                    title={translate("View Details")}
                    aria-label={translate("View Details")}
                    className="p-2 rounded-lg shrink-0 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:text-emerald-400 dark:hover:bg-slate-700"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        {items.length > limit && (
          <div className="p-3">
            <button
              type="button"
              onClick={() => setLimit((l) => l + PANEL_PAGE_SIZE)}
              className="w-full h-9 rounded-lg border border-slate-200 dark:border-slate-600 text-sm font-medium text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-slate-700 transition-colors"
            >
              {translate("Load More")}
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}

export default function MapView() {
  const { userLocation, userState, locationDenied, isLocationLoading } =
    useLocationContext();
  // true below 1280px: phones/tablets (and small laptops) never render the marker list panel
  const hideMarkerPanel = useIsNarrow(1280);

  const [selectedState, setSelectedState] = useState(null); // null = follow userState
  const [mapTarget, setMapTarget] = useState(null);
  const [visible, setVisible] = useState({
    mosque: true,
    grave: true,
    tahfiz: true,
  });

  const activeState = selectedState ?? userState;
  const coords = userLocation
    ? { latitude: userLocation.lat, longitude: userLocation.lng }
    : null;
  const center = userLocation
    ? [userLocation.lat, userLocation.lng]
    : STATE_CENTERS[activeState] || [4.2105, 108.9758];
  const stateFilter = activeState ? { state: activeState } : {};

  const handleStateChange = (v) => {
    setSelectedState(v);
    const stateCenter = STATE_CENTERS[v];
    if (stateCenter) setMapTarget({ center: stateCenter, zoom: STATE_ZOOM });
  };

  const handleLocateMe = () => {
    if (!userLocation) return;
    setSelectedState(null); // follow the user's actual GPS state again
    setMapTarget({
      center: [userLocation.lat, userLocation.lng],
      zoom: DEFAULT_ZOOM,
    });
  };

  const { data: allMosques = [], isLoading: loadingMosques } =
    useGetMosqueCoordinates(coords, stateFilter);

  const { data: allGraves = [], isLoading: loadingGraves } =
    useGetGravesCoordinates(coords, stateFilter);

  const { data: allTahfiz = [], isLoading: loadingTahfiz } =
    useGetTahfizCoordinates({ coordinates: coords, filterState: activeState });

  const loading = loadingMosques || loadingGraves || loadingTahfiz;

  const visibleMosques = visible.mosque ? allMosques : [];
  const visibleGraves = visible.grave ? allGraves : [];
  const visibleTahfiz = visible.tahfiz ? allTahfiz : [];
  const totalVisible =
    visibleMosques.length + visibleGraves.length + visibleTahfiz.length;

  const toggleCategory = (cat) => setVisible((v) => ({ ...v, [cat]: !v[cat] }));

  // desktop marker list → fly close enough for the marker to leave its cluster
  const handleFocusMarker = (m) =>
    setMapTarget({
      center: [parseFloat(m.latitude), parseFloat(m.longitude)],
      zoom: 17,
    });

  if (isLocationLoading) return <PageLoadingComponent />;

  return (
    <div className="flex flex-col bg-background lg:bg-transparent">
      <BackNavigation title={translate("Map View")} rightAction={<TourHelpButton id="MapView" />} />
      <PageTour id="MapView" />
      {/* lg+: toolbar + map (+ marker list on xl) framed as one card filling the viewport height
          (152px = main's lg top/bottom padding + the title row). display:contents below lg. */}
      <div className="contents lg:flex lg:flex-col lg:h-[calc(100dvh-152px)] lg:min-h-[520px] lg:rounded-2xl lg:border lg:border-slate-200 lg:dark:border-slate-700 lg:bg-white lg:dark:bg-slate-800 lg:shadow-sm lg:overflow-hidden">
      <div className="relative z-[1000] flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-border bg-background dark:bg-slate-900 lg:shrink-0 lg:px-5 lg:bg-white lg:border-slate-200 lg:dark:bg-slate-800 lg:dark:border-slate-700">
        <div className="flex items-center gap-2 flex-wrap" data-tour="map-filters">
          <button
            onClick={() => toggleCategory("mosque")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all lg:px-3.5 lg:py-2 lg:text-sm lg:hover:shadow-sm ${
              visible.mosque
                ? "bg-green-100 dark:bg-green-900/30 border-green-400 dark:border-green-700 text-green-800 dark:text-green-400"
                : "bg-slate-100 dark:bg-slate-700 border-slate-200 dark:border-slate-600 text-slate-500 dark:text-slate-400"
            }`}
          >
            <span className={`hidden lg:inline-block w-2.5 h-2.5 rounded-full bg-green-500 ${visible.mosque ? "" : "opacity-40"}`} />
            {translate("Mosque")} ({visibleMosques.length})
          </button>
          <button
            onClick={() => toggleCategory("grave")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all lg:px-3.5 lg:py-2 lg:text-sm lg:hover:shadow-sm ${
              visible.grave
                ? "bg-slate-200 dark:bg-slate-700 border-slate-400 dark:border-slate-500 text-slate-800 dark:text-slate-200"
                : "bg-slate-100 dark:bg-slate-700 border-slate-200 dark:border-slate-600 text-slate-500 dark:text-slate-400"
            }`}
          >
            <span className={`hidden lg:inline-block w-2.5 h-2.5 rounded-full bg-slate-400 ${visible.grave ? "" : "opacity-40"}`} />
            {translate("Grave")} ({visibleGraves.length})
          </button>
          <button
            onClick={() => toggleCategory("tahfiz")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all lg:px-3.5 lg:py-2 lg:text-sm lg:hover:shadow-sm ${
              visible.tahfiz
                ? "bg-blue-100 dark:bg-blue-900/30 border-blue-400 dark:border-blue-700 text-blue-800 dark:text-blue-400"
                : "bg-slate-100 dark:bg-slate-700 border-slate-200 dark:border-slate-600 text-slate-500 dark:text-slate-400"
            }`}
          >
            <span className={`hidden lg:inline-block w-2.5 h-2.5 rounded-full bg-blue-500 ${visible.tahfiz ? "" : "opacity-40"}`} />
            {translate("Tahfiz")} ({visibleTahfiz.length})
          </button>
        </div>

        <div className="flex items-center gap-2" data-tour="map-state">
          <Select
            value={selectedState ?? activeState}
            onValueChange={handleStateChange}
          >
            <SelectTrigger className="w-36 h-7 text-xs dark:bg-slate-800 dark:border-slate-600 dark:text-slate-200 lg:w-48 lg:h-9 lg:text-sm lg:dark:bg-slate-900">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="z-[2000]">
              {STATES_MY.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {loading && (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground lg:w-4 lg:h-4" />
          )}
          <span className="text-xs text-muted-foreground lg:text-sm lg:whitespace-nowrap">
            {totalVisible} {translate("markers")}
          </span>
        </div>
      </div>

      <div className="contents lg:flex lg:flex-1 lg:min-h-0">
      <div
        className="relative lg:!h-auto lg:flex-1 lg:min-w-0 lg:dark:[&_.leaflet-bar_a]:bg-slate-800 lg:dark:[&_.leaflet-bar_a]:text-slate-100 lg:dark:[&_.leaflet-bar_a]:border-slate-600 lg:dark:[&_.leaflet-bar_a:hover]:bg-slate-700 lg:dark:[&_.leaflet-control-attribution]:bg-slate-900/80 lg:dark:[&_.leaflet-control-attribution]:text-slate-400 lg:dark:[&_.leaflet-control-attribution_a]:text-emerald-400"
        data-tour="map-area"
        style={{ height: "calc(100dvh - 230px)", overflow: "hidden" }}
      >
        {locationDenied ? (
          <NoDataCardComponent isNoGPS isPage/>
        ) : <MapContainer
          center={center}
          zoom={DEFAULT_ZOOM}
          style={{ height: "100%", width: "100%" }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            crossOrigin="anonymous"
          />

          <MapFlyTo target={mapTarget} />

          {visible.mosque && (
            <MarkerClusterGroup chunkedLoading>
              {visibleMosques
                .filter(
                  (mosque) =>
                    !isNaN(parseFloat(mosque.latitude)) &&
                    !isNaN(parseFloat(mosque.longitude)),
                )
                .map((mosque) => (
                  <Marker
                    key={mosque.id}
                    position={[parseFloat(mosque.latitude), parseFloat(mosque.longitude)]}
                    icon={categoryIcon.mosque}
                  >
                    <Popup>
                      <div className="min-w-[180px] space-y-0.5">
                        {mosque.photourl && (
                          <img
                            src={mosque.photourl}
                            alt={mosque.name}
                            className="w-full h-24 object-cover rounded mb-1"
                          />
                        )}
                        <p className="font-semibold text-sm">{mosque.name}</p>
                        {mosque.organisation?.name && (
                          <p className="text-xs text-emerald-700">{mosque.organisation.name}</p>
                        )}
                        {mosque.address && (
                          <p className="text-xs text-gray-500">{mosque.address}</p>
                        )}
                        {mosque.state && (
                          <p className="text-xs text-gray-400">{mosque.state}</p>
                        )}
                        {mosque.latitude && mosque.longitude && (
                          <div className="pt-1">
                            <DirectionButton
                              addClass="flex-1"
                              latitude={mosque.latitude}
                              longitude={mosque.longitude}
                            />
                          </div>
                        )}
                        <Link
                          to={`${createPageUrl("MosqueDetailsPage")}?id=${mosque.id}`}
                          className="block pt-1 text-xs font-medium text-emerald-600 hover:underline"
                        >
                          Lihat Butiran →
                        </Link>
                      </div>
                    </Popup>
                  </Marker>
                ))}
            </MarkerClusterGroup>
          )}

          {visible.grave && (
            <MarkerClusterGroup chunkedLoading>
              {visibleGraves
                .filter(
                  (grave) =>
                    !isNaN(parseFloat(grave.latitude)) &&
                    !isNaN(parseFloat(grave.longitude)),
                )
                .map((grave) => (
                  <Marker
                    key={grave.id}
                    position={[
                      parseFloat(grave.latitude),
                      parseFloat(grave.longitude),
                    ]}
                    icon={categoryIcon.grave}
                  >
                    <Popup>
                      <div className="min-w-[180px] space-y-0.5">
                        {grave.photourl && (
                          <img
                            src={grave.photourl}
                            alt={grave.name}
                            className="w-full h-24 object-cover rounded mb-1"
                          />
                        )}
                        <p className="font-semibold text-sm">{grave.name}</p>
                        {grave.organisation?.name && (
                          <p className="text-xs text-slate-600">{grave.organisation.name}</p>
                        )}
                        {grave.address && (
                          <p className="text-xs text-gray-500">{grave.address}</p>
                        )}
                        {grave.state && (
                          <p className="text-xs text-gray-400">{grave.state}</p>
                        )}
                        {grave.latitude && grave.longitude && (
                          <div className="pt-1">
                            <DirectionButton
                              addClass="flex-1"
                              latitude={grave.latitude}
                              longitude={grave.longitude}
                            />
                          </div>
                        )}
                        <Link
                          to={`${createPageUrl("GraveDetails")}?id=${grave.id}`}
                          className="block pt-1 text-xs font-medium text-slate-600 hover:underline"
                        >
                          Lihat Butiran →
                        </Link>
                      </div>
                    </Popup>
                  </Marker>
                ))}
            </MarkerClusterGroup>
          )}

          {visible.tahfiz && (
            <MarkerClusterGroup chunkedLoading>
              {visibleTahfiz
                .filter(
                  (tahfiz) =>
                    !isNaN(parseFloat(tahfiz.latitude)) &&
                    !isNaN(parseFloat(tahfiz.longitude)),
                )
                .map((tahfiz) => (
                  <Marker
                    key={tahfiz.id}
                    position={[
                      parseFloat(tahfiz.latitude),
                      parseFloat(tahfiz.longitude),
                    ]}
                    icon={categoryIcon.tahfiz}
                  >
                    <Popup>
                      <div className="min-w-[180px]">
                        {tahfiz.photourl && (
                          <img
                            src={tahfiz.photourl}
                            alt={tahfiz.name}
                            className="w-full h-28 object-cover rounded mb-2"
                          />
                        )}
                        <p className="font-semibold text-sm">{tahfiz.name}</p>
                        {tahfiz.address && (
                          <p className="text-xs text-gray-500 mt-0.5">
                            {tahfiz.address}
                          </p>
                        )}
                        {tahfiz.state && (
                          <p className="text-xs text-gray-400">
                            {tahfiz.state}
                          </p>
                        )}
                        {tahfiz.phone && (
                          <p className="text-xs text-gray-500">
                            {tahfiz.phone}
                          </p>
                        )}
                        {tahfiz.latitude && tahfiz.longitude && (
                          <div className="pt-1">
                            <DirectionButton
                              addClass="flex-1"
                              latitude={tahfiz.latitude}
                              longitude={tahfiz.longitude}
                            />
                          </div>
                        )}
                        <Link
                          to={`${createPageUrl("TahfizDetails")}?id=${tahfiz.id}`}
                          className="block pt-1 text-xs font-medium text-blue-600 hover:underline"
                        >
                          Lihat Butiran →
                        </Link>
                      </div>
                    </Popup>
                  </Marker>
                ))}
            </MarkerClusterGroup>
          )}
        </MapContainer>}

        {!locationDenied && userLocation && (
          <button
            type="button"
            onClick={handleLocateMe}
            title={translate("Get Current Location")}
            aria-label={translate("Get Current Location")}
            className="absolute bottom-4 right-4 z-[1000] w-11 h-11 rounded-full bg-white dark:bg-slate-800 shadow-lg border border-slate-200 dark:border-slate-600 flex items-center justify-center active:scale-90 transition-transform lg:bottom-6 lg:right-5 lg:hover:bg-emerald-50 lg:dark:hover:bg-slate-700"
          >
            <LocateFixed className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          </button>
        )}
      </div>
      {!hideMarkerPanel && !locationDenied && (
        <MarkerListPanel
          groups={{
            mosque: visibleMosques,
            grave: visibleGraves,
            tahfiz: visibleTahfiz,
          }}
          loading={loading}
          onFocus={handleFocusMarker}
        />
      )}
      </div>
      </div>
    </div>
  );
}
