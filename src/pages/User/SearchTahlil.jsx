// @ts-nocheck
import { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { translate } from '@/utils/translations';
import { showWarning } from '@/components/ToastrNotification.jsx';
import { STATES_MY } from '@/utils/enums';
import { useGetTahfizCoordinates } from '@/mutations/useTahfizMutations';
import { useLocationContext } from '@/providers/LocationProvider';
import { Button } from "@/components/ui/button";
import BackNavigation from '@/components/BackNavigation';
import AdvancedFilters from '@/components/mobile/AdvancedFilters.jsx';
import ListCardSkeletonComponent from '@/components/ListCardSkeletonComponent';
import NoDataCardComponent from '@/components/NoDataCardComponent';
import { createPageUrl, resolveFileUrl } from '@/utils';
import { showEarthDistance, openDirections } from '@/utils/helpers';
import { MapPin, Navigation, Phone } from 'lucide-react';
import BannerImageWithFallback from '@/components/BannerImageWithFallback';
import { useLocation } from 'react-router-dom';
import PageTour, { TourHelpButton } from "@/components/onboarding/PageTour";

export default function SearchTahlil() {
  const navigate = useNavigate();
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
    const favs = JSON.parse(localStorage.getItem('favoritedtahfiz') || '[]');
    return favs.map((fav) => fav.id);
  }, [favoriteVersion]);

  const [filters, setFilters] = useState(() => {
    if (defaultFilter.isFavorited && favoritedTahfizIds.length > 0) {
      return { ids: favoritedTahfizIds };
    }
    return null;
  });

  useEffect(() => {
    if (locationDenied) showWarning(translate('Location not available'));
  }, [locationDenied]);

  useEffect(() => {
    if (defaultFilter.isFavorited) {
      const updatedFavorites = JSON.parse(localStorage.getItem('favoritedtahfiz') || '[]');
      const updatedIds = updatedFavorites.map((f) => f.id);
      setFilters((prev) => ({ ...prev, ids: updatedIds }));
    }
  }, [favoriteVersion]);

  const filterState = useMemo(() => {
    if (filters === null) return currentUserLocationState;
    return filters.state || '';
  }, [filters, currentUserLocationState]);

  const filterName = useMemo(() => filters?.name || '', [filters]);
  const filterAddress = useMemo(() => filters?.address || '', [filters]);

  const { data: tahfizList, isLoading } = useGetTahfizCoordinates({
    coordinates: userLocation
      ? { latitude: userLocation.lat, longitude: userLocation.lng }
      : null,
    isTahlilServiceOnly: true,
    filterName: filters?.ids ? null : filterName,
    filterState: filters?.ids ? null : filterState,
    filterAddress: filters?.ids ? null : filterAddress,
  });

  const visibleList = useMemo(() => {
    if (!tahfizList) return [];
    if (filters?.ids?.length) {
      return tahfizList.filter((t) => filters.ids.includes(t.id));
    }
    return tahfizList;
  }, [tahfizList, filters?.ids]);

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
  }, [displayedCount, visibleList.length]);

  if (defaultFilter.isFavorited && favoritedTahfizIds.length === 0) {
    return (
      <div className="space-y-3 pb-6 px-3 lg:max-w-6xl lg:mx-auto lg:px-0">
        <BackNavigation title={translate('Request Tahlil')} />
        <NoDataCardComponent
          isPage
          title={translate('No Favorited Tahfiz Found')}
          redirectTo="SearchTahfiz"
          redirectLabel={translate('Search Tahfiz')}
        />
      </div>
    );
  }

  return (
    <div className="space-y-3 pb-8 px-3 lg:max-w-6xl lg:mx-auto lg:px-0 lg:space-y-5">
      <BackNavigation title={translate('Request Tahlil')} rightAction={<TourHelpButton id="SearchTahlil" />} />
      <PageTour id="SearchTahlil" />

      {/* lg: the same toolbar card as SearchMosque — context on the left, Filter on the right */}
      <div className="flex items-center gap-2 lg:justify-between lg:gap-4 lg:rounded-2xl lg:border lg:border-slate-200/80 lg:bg-white/80 lg:shadow-sm dark:lg:border-slate-700 dark:lg:bg-slate-800/70 lg:py-2 lg:pl-5 lg:pr-2" data-tour="tahlil-filter">
        <p className="hidden lg:block text-sm text-slate-500 dark:text-slate-400">
          {translate('Select a tahfiz center to continue your Tahlil request.')}
        </p>
        <AdvancedFilters
          parameter={[
            { label: translate('Name'), type: 'text', searchColumn: 'name' },
            { label: translate('Address'), type: 'text', searchColumn: 'address' },
            {
              label: translate('State'),
              type: 'select',
              searchColumn: 'state',
              options: STATES_MY.map((s) => ({ id: s, name: s })),
            },
          ]}
          onApplyFilter={(newFilters) => {
            const cleaned = Object.fromEntries(
              Object.entries(newFilters).filter(([, v]) => v !== '' && v !== null),
            );
            const merged = {
              ...cleaned,
              ...(defaultFilter.isFavorited ? { ids: favoritedTahfizIds } : {}),
            };
            setFilters(Object.keys(merged).length === 0 ? null : merged);
            setDisplayedCount(10);
          }}
        />
      </div>

      {isLoading ? (
        <ListCardSkeletonComponent />
      ) : locationDenied ? (
        <NoDataCardComponent isNoGPS isPage/>
      ) : !visibleList.length ? (
        <NoDataCardComponent
          isPage
          redirectTo="SearchTahfiz"
          redirectLabel={translate('Search Tahfiz')}
        />
      ) : (
        <div className="space-y-3 lg:space-y-0 lg:grid lg:grid-cols-2 xl:grid-cols-3 lg:gap-5">
          {visibleList.slice(0, displayedCount).map((tahfiz, i) => (
            <TahlilQuickCard
              key={tahfiz.id}
              tourTarget={i === 0 ? 'tahlil-card' : undefined}
              tahfiz={tahfiz}
              onRequest={() =>
                navigate(createPageUrl(`TahlilRequestPage?tahfiz=${tahfiz.id}`))
              }
            />
          ))}
          {displayedCount < visibleList.length && (
            <div ref={sentinelRef} className="flex justify-center py-6 lg:col-span-full">
              <div className="h-6 w-6 animate-spin rounded-full border-2 border-violet-400 border-t-transparent" />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function TahlilQuickCard({ tahfiz, onRequest, tourTarget }) {
  return (
    <div data-tour={tourTarget} className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 overflow-hidden lg:flex lg:flex-col lg:transition-shadow lg:hover:shadow-lg lg:hover:border-emerald-200 lg:dark:hover:border-emerald-700">
      <div className="relative h-28 lg:h-40 lg:shrink-0 bg-gradient-to-br from-emerald-600 via-teal-500 to-cyan-500 overflow-hidden">
        <BannerImageWithFallback
          src={resolveFileUrl(tahfiz.photourl, 'bucket-tahfiz-center')}
          alt={tahfiz.name}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-transparent" />

        {tahfiz.distance && (
          <div className="absolute top-2 right-2 flex items-center gap-1 px-2 py-0.5 bg-black/30 backdrop-blur-md rounded-full border border-white/20">
            <MapPin className="w-3 h-3 text-white" />
            <span className="text-[11px] font-semibold text-white">
              {showEarthDistance(tahfiz.distance)}
            </span>
          </div>
        )}

        <div className="absolute bottom-0 left-0 right-0 px-3 pb-2.5">
          <p className="text-sm font-bold text-white leading-tight line-clamp-1 lg:text-base">{tahfiz.name}</p>
          <p className="text-white/70 text-[11px] flex items-center gap-1 mt-0.5">
            <MapPin className="w-2.5 h-2.5" />
            {tahfiz.state}
          </p>
        </div>
      </div>

      <div className="px-3 py-2.5 space-y-2 lg:flex-1 lg:flex lg:flex-col lg:px-4 lg:py-3.5">
        {tahfiz.serviceoffered?.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {tahfiz.serviceoffered.slice(0, 4).map((s, i) => (
              <span
                key={i}
                className="px-2 py-0.5 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 text-[10px] font-medium rounded-full"
              >
                {s}
              </span>
            ))}
            {tahfiz.serviceoffered.length > 4 && (
              <span className="px-2 py-0.5 bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 text-slate-400 dark:text-slate-500 text-[10px] rounded-full">
                +{tahfiz.serviceoffered.length - 4}
              </span>
            )}
          </div>
        )}

        <div className="flex items-center gap-2 lg:!mt-auto lg:pt-2">
          <Button
            onClick={onRequest}
            className="flex-1 h-9 rounded-xl bg-gradient-to-r from-violet-600 to-violet-500 text-white text-xs font-semibold shadow-sm active:opacity-80 lg:h-10 lg:text-sm lg:hover:from-violet-700 lg:hover:to-violet-600"
          >
            {translate('Request Tahlil')}
          </Button>
          {tahfiz.phone && (
            <a
              href={`tel:${tahfiz.phone}`}
              className="h-9 w-9 flex items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-600 shrink-0 lg:h-10 lg:w-10"
            >
              <Phone className="w-4 h-4" />
            </a>
          )}
          {tahfiz.latitude && tahfiz.longitude && (
            <button
              onClick={() => openDirections(tahfiz.latitude, tahfiz.longitude)}
              className="h-9 w-9 flex items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-sm active:opacity-75 shrink-0 lg:h-10 lg:w-10 lg:hover:from-emerald-600 lg:hover:to-teal-600"
            >
              <Navigation className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
