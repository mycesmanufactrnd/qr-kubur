// @ts-nocheck
import { useState, useEffect, useRef } from 'react';
import { showWarning } from '@/components/ToastrNotification.jsx';
import AdvancedFilters from '@/components/mobile/AdvancedFilters.jsx';
import { translate } from '@/utils/translations';
import BackNavigation from '@/components/BackNavigation';
import HeritageCardList from '@/components/HeritageCardList';
import ListCardSkeletonComponent from '@/components/ListCardSkeletonComponent';
import NoDataCardComponent from '@/components/NoDataCardComponent';
import { STATES_MY } from '@/utils/enums';
import { useGetHeritageSitesCoordinates } from '@/mutations/useHeritageMutations';
import { useLocationContext } from '@/providers/LocationProvider';
import ShowNearLocation from '@/components/ShowNearLocation';

export default function SearchGrave() {
  const [displayedCount, setDisplayedCount] = useState(10);
  const { userLocation, locationDenied, userState } = useLocationContext();
  const [filters, setFilters] = useState({ state: userState });

  useEffect(() => {
    if (locationDenied) {
      showWarning('Lokasi tidak tersedia');
    }
  }, [locationDenied]);

  const {
    data: heritageSiteList = [],
    isLoading
  } = useGetHeritageSitesCoordinates(
    userLocation
      ? { latitude: userLocation.lat, longitude: userLocation.lng }
      : undefined,
    filters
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
  }, [displayedCount, heritageSiteList.length]);

  return (
    <div className="space-y-3 pb-2 lg:max-w-6xl lg:mx-auto lg:px-0 lg:grid lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:items-center lg:gap-x-4 lg:gap-y-5 lg:space-y-0 lg:[&>*]:col-span-full lg:[&>hr]:hidden">
      <BackNavigation title="Search Heritage Site" />
      <div aria-hidden="true" className="hidden lg:block lg:row-start-2 lg:self-stretch rounded-2xl border border-slate-200/80 bg-white/80 shadow-sm dark:border-slate-700 dark:bg-slate-800/70" />
      <ShowNearLocation className="lg:my-0 lg:py-3 lg:pl-4 lg:row-start-2 lg:!col-start-1 lg:!col-end-auto" />
      <div className="flex items-center gap-2 rounded-xl lg:row-start-2 lg:!col-start-3 lg:!col-end-auto lg:py-2 lg:pr-2">
        <AdvancedFilters
          parameter={[
            { label: "Name", type: "text", searchColumn: "name" },
            { label: "Address", type: "text", searchColumn: "address" },
            {
              label: "State",
              type: "select",
              searchColumn: "state",
              options: STATES_MY.map((s) => ({ id: s, name: s })),
            },
          ]}
          onApplyFilter={(newFilters) => {
            setFilters(newFilters);
            setDisplayedCount(10);
          }}
        />
      </div>

      {isLoading ? (
        <ListCardSkeletonComponent/>
      ) : locationDenied ? (
        <NoDataCardComponent isNoGPS isPage />
      ) : heritageSiteList.length === 0 ? (
        <NoDataCardComponent isPage/>
      ) : (
        <div className="space-y-3 lg:space-y-0 lg:grid lg:grid-cols-2 xl:grid-cols-3 lg:gap-5">
          {heritageSiteList.slice(0, displayedCount).map((heritage, index) => (
            <HeritageCardList
              key={heritage.id}
              site={heritage}
              distance={heritage.distance}
              index={index}
              nextPageUrl={'HeritageDetails'}
            />
          ))}

          {displayedCount < heritageSiteList.length && (
            <div ref={sentinelRef} className="flex justify-center py-6 lg:col-span-full">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-amber-400 border-t-transparent" />
            </div>
          )}
        </div>
      )}
    </div>
  );
}