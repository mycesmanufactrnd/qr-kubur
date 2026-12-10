// @ts-nocheck
import { useState, useEffect, useMemo, useRef } from "react";
import { translate } from "@/utils/translations";
import { showWarning } from "@/components/ToastrNotification.jsx";
import { STATES_MY } from "@/utils/enums";
import { useGetTahfizCoordinates } from "@/mutations/useTahfizMutations";
import { useLocationContext } from "@/providers/LocationProvider";
import BackNavigation from "@/components/BackNavigation";
import AdvancedFilters from "@/components/mobile/AdvancedFilters.jsx";
import ListCardSkeletonComponent from "@/components/ListCardSkeletonComponent";
import FoundDataLength from "@/components/FoundDataLength";
import ShowNearLocation from "@/components/ShowNearLocation";
import NoDataCardComponent from "@/components/NoDataCardComponent";
import TahfizCardList from "@/components/TahfizCardList";
import { useLocation } from "react-router-dom";

export default function SearchTahfiz() {
  const location = useLocation();
  const defaultFilter = location.state || {};
  const [displayedCount, setDisplayedCount] = useState(10);
  const {
    userLocation,
    locationDenied,
    userState: currentUserLocationState,
  } = useLocationContext();

  const [favoriteVersion, setFavoriteVersion] = useState(0);

  const favoritedTahfizIds = useMemo(() => {
    const favs = JSON.parse(localStorage.getItem("favoritedtahfiz") || "[]");
    return favs.map((fav) => fav.id);
  }, [favoriteVersion]);

  const [filters, setFilters] = useState(() => {
    if (defaultFilter.isFavorited && favoritedTahfizIds.length > 0) {
      return { ids: favoritedTahfizIds };
    }
    return null;
  });

  useEffect(() => {
    if (locationDenied) {
      showWarning(translate("Location not available"));
    }
  }, [locationDenied]);

  useEffect(() => {
    if (defaultFilter.isFavorited) {
      const updatedFavorites = JSON.parse(
        localStorage.getItem("favoritedtahfiz") || "[]",
      );
      const updatedIds = updatedFavorites.map((f) => f.id);
      setFilters((prev) => ({ ...prev, ids: updatedIds }));
    }
  }, [favoriteVersion]);

  const filterState = useMemo(() => {
    if (filters === null) return currentUserLocationState;
    return filters.state || "";
  }, [filters, currentUserLocationState]);

  const filterName = useMemo(() => {
    return filters?.name || "";
  }, [filters]);

  const filterAddress = useMemo(() => {
    return filters?.address || "";
  }, [filters]);

  const { data: tahfizList, isLoading } = useGetTahfizCoordinates({
    coordinates: userLocation
      ? { latitude: userLocation.lat, longitude: userLocation.lng }
      : null,
    isTahlilServiceOnly: false,
    filterName: filters?.ids ? null : filterName,
    filterState: filters?.ids ? null : filterState,
    filterAddress: filters?.ids ? null : filterAddress,
  });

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
  }, [displayedCount, tahfizList?.length]);

  if (defaultFilter.isFavorited && favoritedTahfizIds.length === 0) {
    return (
      <div className="space-y-3 pb-6 px-1 lg:max-w-6xl lg:mx-auto lg:px-0">
        <BackNavigation title={translate("Search Tahfiz")} />
        <FoundDataLength dataList={[]} data="Tahfiz" />
        <NoDataCardComponent
          isPage
          title={translate("No Favorited Tahfiz Found")}
        />
      </div>
    );
  }

  return (
    <div className="space-y-3 pb-6 px-1 lg:max-w-6xl lg:mx-auto lg:px-0 lg:grid lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:items-center lg:gap-x-4 lg:gap-y-5 lg:space-y-0 lg:[&>*]:col-span-full lg:[&>hr]:hidden">
      <BackNavigation title={translate("Search Tahfiz")} />
      <div aria-hidden="true" className="hidden lg:block lg:row-start-2 lg:self-stretch rounded-2xl border border-slate-200/80 bg-white/80 shadow-sm dark:border-slate-700 dark:bg-slate-800/70" />
      <ShowNearLocation className="lg:my-0 lg:py-3 lg:pl-4 lg:row-start-2 lg:!col-start-1 lg:!col-end-auto" />
      {!isLoading && (
        <FoundDataLength
          dataList={tahfizList ?? []}
          data="Tahfiz"
          className="hidden lg:block lg:my-0 lg:row-start-2 lg:!col-start-2 lg:!col-end-auto lg:border-l lg:border-slate-200 lg:pl-4 lg:dark:border-slate-700"
        />
      )}
      <div className="flex items-center gap-2 rounded-xl lg:row-start-2 lg:!col-start-3 lg:!col-end-auto lg:py-2 lg:pr-2">
        <AdvancedFilters
          parameter={[
            { label: translate("Name"), type: "text", searchColumn: "name" },
            {
              label: translate("Address"),
              type: "text",
              searchColumn: "address",
            },
            {
              label: translate("State"),
              type: "select",
              searchColumn: "state",
              options: STATES_MY.map((s) => ({ id: s, name: s })),
            },
          ]}
          onApplyFilter={(newFilters) => {
            const cleanedFilters = Object.fromEntries(
              Object.entries(newFilters).filter(
                ([_, v]) => v !== "" && v !== null,
              ),
            );
            const mergedFilters = {
              ...cleanedFilters,
              ...(defaultFilter.isFavorited ? { ids: favoritedTahfizIds } : {}),
            };

            setFilters(
              Object.keys(mergedFilters).length === 0 ? null : mergedFilters,
            );
            setDisplayedCount(10);
          }}
        />
      </div>
      <br className="lg:hidden" />
      {isLoading ? (
        <ListCardSkeletonComponent />
      ) : locationDenied ? (
        <NoDataCardComponent isNoGPS isPage/>
      ) : !tahfizList || tahfizList.length === 0 ? (
        <NoDataCardComponent isPage />
      ) : (
        <div className="space-y-4 lg:space-y-0 lg:grid lg:grid-cols-2 xl:grid-cols-3 lg:gap-5">
          {tahfizList.slice(0, displayedCount).map((tahfiz) => (
            <TahfizCardList
              key={tahfiz.id}
              tahfiz={tahfiz}
              onFavoriteChange={() => setFavoriteVersion((prev) => prev + 1)}
            />
          ))}
          {displayedCount < tahfizList.length && (
            <div ref={sentinelRef} className="flex justify-center py-6 lg:col-span-full">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-teal-400 border-t-transparent" />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
