// @ts-nocheck
import { useState, useEffect, useRef } from 'react';
import AdvancedFilters from '@/components/mobile/AdvancedFilters.jsx';
import { translate } from '@/utils/translations';
import BackNavigation from '@/components/BackNavigation';
import ListCardSkeletonComponent from '@/components/ListCardSkeletonComponent';
import NoDataCardComponent from '@/components/NoDataCardComponent';
import { useGetWaqfProject } from '@/mutations/useWaqfProjectMutations';
import WaqfCard from '@/components/waqf/WaqfCard';
import { WaqfCategory } from '@/utils/enums';
import ShowNearLocation from '@/components/ShowNearLocation';

export default function SearchWaqf() {
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [filters, setFilters] = useState({});
    const [waqfList, setWaqfList] = useState([]);

    const { data, isLoading, refetch } = useGetWaqfProject(page, pageSize, filters);

    const hasMore = (data?.total ?? 0) > page * pageSize;

    useEffect(() => {
      if (!data?.items) return;
      setWaqfList((prev) => (page === 1 ? data.items : [...prev, ...data.items]));
    }, [data, page]);

    const handleApplyFilter = (newFilters) => {
      setFilters(newFilters);
      setPage(1);
    };

    const sentinelRef = useRef(null);
    useEffect(() => {
      const el = sentinelRef.current;
      if (!el) return;
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting && hasMore && !isLoading)
            setPage((prev) => prev + 1);
        },
        { threshold: 0.1 },
      );
      observer.observe(el);
      return () => observer.disconnect();
    }, [hasMore, isLoading]);

    return (
        <div className="space-y-3 pb-2 lg:max-w-6xl lg:mx-auto lg:px-0 lg:grid lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:items-center lg:gap-x-4 lg:gap-y-5 lg:space-y-0 lg:[&>*]:col-span-full lg:[&>hr]:hidden">
        <BackNavigation title="Search Waqf Project" />
        <div aria-hidden="true" className="hidden lg:block lg:row-start-2 lg:self-stretch rounded-2xl border border-slate-200/80 bg-white/80 shadow-sm dark:border-slate-700 dark:bg-slate-800/70" />
        <ShowNearLocation className="lg:my-0 lg:py-3 lg:pl-4 lg:row-start-2 lg:!col-start-1 lg:!col-end-auto" />

        <div className="flex items-center gap-2 rounded-xl lg:row-start-2 lg:!col-start-3 lg:!col-end-auto lg:py-2 lg:pr-2">
            <AdvancedFilters
                parameter={[
                    { label: "Waqf Name", type: "text", searchColumn: "waqfname" },
                    { label: "Location", type: "text", searchColumn: "location" },
                    {
                        label: translate("Category"),
                        type: "select",
                        searchColumn: "category",
                        options: Object.values(WaqfCategory).map((category) => ({
                            id: category,
                            name: category,
                        }))
                    },
                ]}
                onApplyFilter={handleApplyFilter}
            />
        </div>

        {isLoading && page === 1 ? (
            <ListCardSkeletonComponent/>
        ) : waqfList.length === 0 ? (
            <NoDataCardComponent isPage/>
        ) : (
            <div className="space-y-3 lg:space-y-0 lg:grid lg:grid-cols-2 xl:grid-cols-3 lg:gap-5 dark:[&_.text-slate-600]:text-slate-300 dark:[&_.text-slate-700]:text-slate-200 dark:[&_.bg-slate-50]:bg-slate-700/40">
            {waqfList.map((waqf, index) => (
                <WaqfCard key={waqf.id} project={waqf} isView={true}/>
            ))}

            {hasMore && (
              <div ref={sentinelRef} className="flex justify-center py-6 lg:col-span-full">
                <div className="h-6 w-6 animate-spin rounded-full border-2 border-emerald-400 border-t-transparent" />
              </div>
            )}
            </div>
        )}
        </div>
    );
}