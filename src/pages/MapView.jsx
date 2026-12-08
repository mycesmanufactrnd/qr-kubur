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

export default function MapView() {
  const { userLocation, userState, locationDenied, isLocationLoading } =
    useLocationContext();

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

  if (isLocationLoading) return <PageLoadingComponent />;

  return (
    <div className="flex flex-col bg-background">
      <BackNavigation title={translate("Map View")} rightAction={<TourHelpButton id="MapView" />} />
      <PageTour id="MapView" />
      <div className="relative z-[1000] flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-border bg-background dark:bg-slate-900">
        <div className="flex items-center gap-2 flex-wrap" data-tour="map-filters">
          <button
            onClick={() => toggleCategory("mosque")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
              visible.mosque
                ? "bg-green-100 dark:bg-green-900/30 border-green-400 dark:border-green-700 text-green-800 dark:text-green-400"
                : "bg-slate-100 dark:bg-slate-700 border-slate-200 dark:border-slate-600 text-slate-500 dark:text-slate-400"
            }`}
          >
            {translate("Mosque")} ({visibleMosques.length})
          </button>
          <button
            onClick={() => toggleCategory("grave")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
              visible.grave
                ? "bg-slate-200 dark:bg-slate-700 border-slate-400 dark:border-slate-500 text-slate-800 dark:text-slate-200"
                : "bg-slate-100 dark:bg-slate-700 border-slate-200 dark:border-slate-600 text-slate-500 dark:text-slate-400"
            }`}
          >
            {translate("Grave")} ({visibleGraves.length})
          </button>
          <button
            onClick={() => toggleCategory("tahfiz")}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
              visible.tahfiz
                ? "bg-blue-100 dark:bg-blue-900/30 border-blue-400 dark:border-blue-700 text-blue-800 dark:text-blue-400"
                : "bg-slate-100 dark:bg-slate-700 border-slate-200 dark:border-slate-600 text-slate-500 dark:text-slate-400"
            }`}
          >
            {translate("Tahfiz")} ({visibleTahfiz.length})
          </button>
        </div>

        <div className="flex items-center gap-2" data-tour="map-state">
          <Select
            value={selectedState ?? activeState}
            onValueChange={handleStateChange}
          >
            <SelectTrigger className="w-36 h-7 text-xs dark:bg-slate-800 dark:border-slate-600 dark:text-slate-200">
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
            <Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground" />
          )}
          <span className="text-xs text-muted-foreground">
            {totalVisible} {translate("markers")}
          </span>
        </div>
      </div>

      <div
        className="relative"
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
            className="absolute bottom-4 right-4 z-[1000] w-11 h-11 rounded-full bg-white dark:bg-slate-800 shadow-lg border border-slate-200 dark:border-slate-600 flex items-center justify-center active:scale-90 transition-transform"
          >
            <LocateFixed className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          </button>
        )}
      </div>
    </div>
  );
}
