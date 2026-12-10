// @ts-nocheck
import { useEffect, useMemo, useRef, useState } from "react";
import { useGetMosqueCoordinates } from "@/mutations/useMosqueMutations";
import { translate } from "@/utils/translations";
import BackNavigation from "@/components/BackNavigation";
import { STATES_MY } from "@/utils/enums";
import { useLocationContext } from "@/providers/LocationProvider";
import ListCardSkeletonComponent from "@/components/ListCardSkeletonComponent";
import NoDataCardComponent from "@/components/NoDataCardComponent";
import MosqueCardList from "@/components/MosqueCardList";
import AdvancedFilters from "@/components/mobile/AdvancedFilters";
import FoundDataLength from "@/components/FoundDataLength";
import { useLocation } from "react-router-dom";
import ShowNearLocation from "@/components/ShowNearLocation";
import { showWarning } from "@/components/ToastrNotification";

export default function SearchMosque() {
  const location = useLocation();
  const defaultFilter = location.state || {};
  const [displayedCount, setDisplayedCount] = useState(10);
  const { userLocation, userState, locationDenied } = useLocationContext();

  const [favoriteVersion, setFavoriteVersion] = useState(0);

  useEffect(() => {
    if (locationDenied) {
      showWarning(translate("Location not available"));
    }
  }, [locationDenied]);

  const favoritedMosqueIds = useMemo(() => {
    return JSON.parse(localStorage.getItem("favoritedmosque") || "[]");
  }, [favoriteVersion]);

  useEffect(() => {
    if (defaultFilter.isFavorited) {
      setFilters({ ids: favoritedMosqueIds });
    }
  }, [favoriteVersion, favoritedMosqueIds]);

  const [filters, setFilters] = useState(() => {
    if (defaultFilter.isFavorited && favoritedMosqueIds.length > 0) {
      return { ids: favoritedMosqueIds };
    }

    return { state: userState };
  });

  const { data: mosques = [], isLoading } = useGetMosqueCoordinates(
    userLocation
      ? { latitude: userLocation.lat, longitude: userLocation.lng }
      : null,
    filters,
  );

  const sentinelRef = useRef(null);
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setDisplayedCount((prev) => prev + 10);
      },
      { threshold: 0.1 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [displayedCount, mosques.length]);

  if (defaultFilter.isFavorited && favoritedMosqueIds.length === 0) {
    return (
      <div className="space-y-3 pb-2 lg:max-w-6xl lg:mx-auto lg:px-0 lg:grid lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:items-center lg:gap-x-4 lg:gap-y-5 lg:space-y-0 lg:[&>*]:col-span-full lg:[&>hr]:hidden">
        <BackNavigation title={translate("Search Mosque") || "Cari Masjid"} />
        <div aria-hidden="true" className="hidden lg:block lg:row-start-2 lg:self-stretch rounded-2xl border border-slate-200/80 bg-white/80 shadow-sm dark:border-slate-700 dark:bg-slate-800/70" />
        <ShowNearLocation className="lg:my-0 lg:py-3 lg:pl-4 lg:row-start-2 lg:!col-start-1 lg:!col-end-auto" />
        <div className="flex items-center gap-2 rounded-xl lg:row-start-2 lg:!col-start-3 lg:!col-end-auto lg:py-2 lg:pr-2">
          <AdvancedFilters
            parameter={[
              { label: "Name", type: "text", searchColumn: "name" },
              {
                label: "State",
                type: "select",
                searchColumn: "state",
                options: STATES_MY.map((s) => ({ id: s, name: s })),
              },
              {
                label: "Can Arrange Funeral",
                type: "checkbox",
                searchColumn: "canarrangefuneral",
              },
              {
                label: "Has Death Charity",
                type: "checkbox",
                searchColumn: "hasdeathcharity",
              },
            ]}
            onApplyFilter={setFilters}
          />
        </div>
        <FoundDataLength dataList={[]} data="mosques" className="lg:my-0 lg:row-start-2 lg:!col-start-2 lg:!col-end-auto lg:border-l lg:border-slate-200 lg:pl-4 lg:dark:border-slate-700" />
        <NoDataCardComponent
          isPage
          title={translate("No Favorited Mosques Found")}
        />
      </div>
    );
  }

  return (
    <div className="space-y-3 pb-2 lg:max-w-6xl lg:mx-auto lg:px-0 lg:grid lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:items-center lg:gap-x-4 lg:gap-y-5 lg:space-y-0 lg:[&>*]:col-span-full lg:[&>hr]:hidden">
      <BackNavigation title={translate("Search Mosque") || "Cari Masjid"} />
      <div aria-hidden="true" className="hidden lg:block lg:row-start-2 lg:self-stretch rounded-2xl border border-slate-200/80 bg-white/80 shadow-sm dark:border-slate-700 dark:bg-slate-800/70" />
      <ShowNearLocation className="lg:my-0 lg:py-3 lg:pl-4 lg:row-start-2 lg:!col-start-1 lg:!col-end-auto" />
      <div className="flex items-center gap-2 rounded-xl lg:row-start-2 lg:!col-start-3 lg:!col-end-auto lg:py-2 lg:pr-2">
        <AdvancedFilters
          parameter={[
            { label: "Name", type: "text", searchColumn: "name" },
            {
              label: "State",
              type: "select",
              searchColumn: "state",
              options: STATES_MY.map((s) => ({ id: s, name: s })),
            },
            {
              label: "Can Arrange Funeral",
              type: "checkbox",
              searchColumn: "canarrangefuneral",
            },
            {
              label: "Has Death Charity",
              type: "checkbox",
              searchColumn: "hasdeathcharity",
            },
          ]}
          onApplyFilter={(newFilters) => {
            setFilters((prev) => ({
              ...newFilters,
              ...(defaultFilter.isFavorited ? { ids: favoritedMosqueIds } : {}),
            }));
            setDisplayedCount(10);
          }}
        />
      </div>

      {!isLoading && (
        <FoundDataLength
          dataList={mosques}
          data="mosques"
          className="lg:my-0 lg:row-start-2 lg:!col-start-2 lg:!col-end-auto lg:border-l lg:border-slate-200 lg:pl-4 lg:dark:border-slate-700"
        />
      )}

      {isLoading ? (
        <ListCardSkeletonComponent />
      ) : locationDenied ? (
        <NoDataCardComponent isNoGPS isPage />
      ) : mosques.length === 0 ? (
        <NoDataCardComponent isPage title={translate("No Mosque Found")} />
      ) : (
        <div className="space-y-4 px-1 lg:px-0 lg:space-y-0 lg:grid lg:grid-cols-2 xl:grid-cols-3 lg:gap-5">
          {mosques.slice(0, displayedCount).map((item) => (
            <MosqueCardList
              key={item.id}
              mosque={item}
              onFavoriteChange={() => setFavoriteVersion((prev) => prev + 1)}
            />
          ))}

          {displayedCount < mosques.length && (
            <div ref={sentinelRef} className="flex justify-center py-6 lg:col-span-full">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-stone-400 border-t-transparent" />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
