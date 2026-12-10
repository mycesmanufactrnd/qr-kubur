// @ts-nocheck
import { useEffect, useRef, useState } from "react";
import {
  Link,
  useNavigate,
  useLocation,
  useSearchParams,
} from "react-router-dom";
import { createPageUrl, resolveFileUrl } from "@/utils/index";
import { backNavigationMap } from "@/back-navigating-pages.config";
import {
  MapPin,
  Search,
  Calendar,
  Phone,
  Share2,
  ArrowLeft,
  Hash,
  Info,
  ImageIcon,
  Building2,
  ChevronDown,
  ChevronRight,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import GraveServiceIcon from "@/components/icons/GraveServiceIcon";
import { Badge } from "@/components/ui/badge";
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsibleContent,
} from "@/components/ui/collapsible";
import ShareButton from "@/components/ShareButton";
import InitialAvatarImage from "@/components/InitialAvatarImage";
import DirectionButton from "@/components/DirectionButton";
import { useGetGraveById } from "@/mutations/useGraveMutations";
import { useGetDeadPersonByGraveId } from "@/mutations/useDeadPersonMutations";
import { useGetGraveServiceByState } from "@/mutations/useOrganisationMutations";
import { useGetFamilyTreeByGoogleUser } from "@/mutations/useFamilyTreeMutations";
import PageLoadingComponent from "@/components/PageLoadingComponent";
import NoDataCardComponent from "@/components/NoDataCardComponent";
import ListCardSkeletonComponent from "@/components/ListCardSkeletonComponent";
import { translate } from "@/utils/translations";
import { shareLink } from "@/utils/helpers";
import DonationButton from "@/components/DonationButton";
import { ImageViewer } from "@/components/ImageViewer";
import AddFamilyMemberButton from "@/components/AddFamilyMemberButton";
import { getStoredGoogleUser } from "@/utils/auth";
import AdvancedFilters from "@/components/mobile/AdvancedFilters";

export default function GraveDetails() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const handleBack = () => {
    const matched = Object.entries(backNavigationMap).find(
      ([pageName]) => createPageUrl(pageName) === location.pathname,
    );
    navigate(matched ? matched[1] : -1, { replace: true });
  };
  const graveId = searchParams.get("id")
    ? Number(searchParams.get("id"))
    : null;

  const [filters, setFilters] = useState({
    name: "",
    date: "",
    gravelot: "",
    familyOnly: false,
  });

  const [displayedCount, setDisplayedCount] = useState(10);
  const [isServicesOpen, setIsServicesOpen] = useState(false);
  const [googleUser] = useState(() => getStoredGoogleUser());

  const { data: familyMembers = [] } = useGetFamilyTreeByGoogleUser(googleUser?.id);
  const familyDeadPersonIds = new Set(
    familyMembers.map((m) => m.deadperson?.id).filter(Boolean),
  );

  const {
    data: grave,
    isLoading: graveLoading,
    isError: isGraveDetailsError,
  } = useGetGraveById(graveId);

  const { data: personsData = [], isLoading: personsLoading } =
    useGetDeadPersonByGraveId({
      graveId: graveId ?? 0,
    });

  const graveState = grave?.state?.trim() || "";

  const {
    data: graveServiceOrganisations = [],
    isLoading: isGraveServiceOrganisationsLoading,
  } = useGetGraveServiceByState(graveState, grave?.organisation?.id ?? null);

  const handleApplyFilter = (newFilters) => {
    setFilters((prev) => ({ ...prev, ...newFilters }));
    setDisplayedCount(10);
  };

  const filtered =
    personsData &&
    personsData.filter((p) => {
      const matchesName =
        !filters.name ||
        p.name?.toLowerCase().includes(filters.name.toLowerCase());
      const matchesDate =
        !filters.date ||
        (p.dateofdeath && String(p.dateofdeath).startsWith(filters.date));
      const matchesGravelot =
        !filters.gravelot ||
        p.gravelot?.toLowerCase().includes(filters.gravelot.toLowerCase());
      const matchesFamily =
        !filters.familyOnly || familyDeadPersonIds.has(p.id);
      return matchesName && matchesDate && matchesGravelot && matchesFamily;
    });

  const displayedPersons = filtered && filtered.slice(0, displayedCount);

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
  }, [displayedCount, filtered.length]);

  if (graveLoading) return <PageLoadingComponent />;

  if (!grave || isGraveDetailsError) {
    return <NoDataCardComponent isPage />;
  }

  return (
    <div className="min-h-screen lg:min-h-0">
      <div className="relative h-72 md:h-80 bg-gradient-to-br from-emerald-500 via-teal-500 to-cyan-600 overflow-hidden lg:max-w-6xl lg:mx-auto lg:rounded-3xl lg:shadow-sm">
        {grave.photourl ? (
          <img
            src={resolveFileUrl(grave.photourl, "bucket-grave")}
            referrerPolicy="no-referrer"
            onError={(e) => { e.currentTarget.style.display = "none"; }}
            alt={grave.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <></>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />

        <button
          onClick={handleBack}
          className="absolute top-4 left-4 p-2 bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm rounded-full shadow-lg z-20 hover:bg-white dark:hover:bg-slate-800 transition-colors"
        >
          <ArrowLeft className="w-5 h-5 text-stone-700 dark:text-slate-200" />
        </button>

        <button
          onClick={(e) => {
            e.stopPropagation();
            shareLink({
              title: grave?.name,
              text: `Grave: ${grave?.name}`,
              url: window.location.href,
            });
          }}
          className="absolute top-4 right-4 p-2 bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm rounded-full shadow-lg lg:hover:bg-white lg:dark:hover:bg-slate-800 lg:transition-colors"
        >
          <Share2 className="w-5 h-5 text-stone-700 dark:text-slate-200" />
        </button>

        <div className="absolute bottom-0 left-0 right-0 p-6 md:p-8 lg:pr-72">
          <div className="max-w-6xl mx-auto">
            <div className="flex items-center gap-2 mb-3">
              <Badge className="bg-white/20 backdrop-blur-sm text-white border-0 px-3 py-1">
                <MapPin className="w-3 h-3 mr-1" />
                {grave.state}
              </Badge>
            </div>
            <h1 className="text-3xl md:text-4xl font-bold text-white mb-2 leading-tight tracking-tight">
              {grave.name}
            </h1>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto py-8 lg:pb-0">
        <div className="flex flex-wrap gap-3 mb-8 -mt-12 relative z-10 px-4 lg:-mt-8 lg:mb-6 lg:h-0 lg:px-8 lg:flex-nowrap lg:items-end lg:justify-end lg:-translate-y-8 lg:[&>a]:flex-none">
          <DirectionButton
            latitude={grave.latitude}
            longitude={grave.longitude}
          />
          {grave.organisation && (
            <DonationButton
              recipientId={String(grave.organisation?.id)}
              recipientType={"organisation"}
              state={grave.state}
            />
          )}
        </div>

        <div className="grid lg:grid-cols-[minmax(0,1fr)_260px] xl:grid-cols-[minmax(0,1fr)_320px] gap-2 items-start px-1 lg:gap-6 lg:px-0">
          <div className="space-y-6 lg:order-2 lg:sticky lg:top-6">
            <Card className="border-0 shadow-sm overflow-hidden bg-white dark:bg-slate-800">
              <CardHeader className="bg-slate-50/50 dark:bg-slate-700/50 border-b border-slate-100 dark:border-slate-700 py-3 px-4">
                <CardTitle className="text-base flex items-center gap-2 text-slate-800 dark:text-slate-100">
                  <Info className="w-4 h-4 text-emerald-600" />
                  {translate("Cemetery Information")}
                </CardTitle>
              </CardHeader>

              <CardContent className="py-4 px-4 space-y-3">
                <div className="flex items-center gap-3 p-2.5 bg-slate-50 dark:bg-slate-700 rounded-lg border border-slate-100 dark:border-slate-600">
                  <div className="w-8 h-8 bg-emerald-100 dark:bg-emerald-900/30 rounded-full flex items-center justify-center shrink-0">
                    <Phone className="w-4 h-4 text-emerald-600" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-[9px] uppercase font-semibold text-slate-400 tracking-wide">
                      {translate("Supervisor (PIC)")}
                    </p>

                    <p className="font-medium text-sm text-slate-700 dark:text-slate-200 truncate">
                      {grave.picname || translate("No information")}
                    </p>

                    {grave.picphoneno && (
                      <a
                        href={`tel:${grave.picphoneno}`}
                        className="text-[11px] text-emerald-600 font-semibold hover:underline"
                      >
                        {grave.picphoneno}
                      </a>
                    )}
                  </div>
                </div>

                {(grave.lot || grave.block) && (
                  <div className="flex items-center gap-3 p-2.5 bg-slate-50 dark:bg-slate-700 rounded-lg border border-slate-100 dark:border-slate-600">
                    <div className="w-8 h-8 bg-emerald-100 dark:bg-emerald-900/30 rounded-full flex items-center justify-center shrink-0">
                      <Hash className="w-4 h-4 text-emerald-600" />
                    </div>

                    <div>
                      <p className="text-[9px] uppercase font-semibold text-slate-400 tracking-wide">
                        {translate("Lot / Block")}
                      </p>

                      <p className="font-semibold text-base text-slate-700 dark:text-slate-200">
                        {[
                          grave.lot && `${translate("Lot")} ${grave.lot}`,
                          grave.block && `${translate("Block")} ${grave.block}`,
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
          <div className="space-y-4 lg:order-1">
            <Collapsible
              open={isServicesOpen}
              onOpenChange={setIsServicesOpen}
            >
              <Card className="border-0 shadow-sm bg-white dark:bg-slate-800 overflow-hidden">
                <CollapsibleTrigger asChild>
                  <button
                    type="button"
                    className="w-full flex items-center justify-between gap-2 py-3 px-4 text-left lg:hover:bg-slate-50 lg:dark:hover:bg-slate-700/50 lg:transition-colors"
                  >
                    <CardTitle className="text-base flex items-center gap-2 text-slate-800 dark:text-slate-100">
                      <GraveServiceIcon className="w-4 h-4 text-violet-600" />
                      {translate("Grave Service")}
                    </CardTitle>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                        isServicesOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                </CollapsibleTrigger>

                <CollapsibleContent>
                  <CardContent className="px-4 pb-4 pt-0 space-y-2">
                    {isGraveServiceOrganisationsLoading ? (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {translate("Loading...")}
                      </p>
                    ) : graveServiceOrganisations.length === 0 ? (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {translate(
                          "No grave service organisations available in this state",
                        )}
                      </p>
                    ) : (
                      graveServiceOrganisations.map((organisation) => (
                        <Link
                          key={organisation.id}
                          to={`${createPageUrl("OrganisationDetails")}?id=${organisation.id}&graveId=${graveId}`}
                          className="block"
                        >
                          <div className="flex items-start gap-3 p-3 rounded-lg border border-slate-100 dark:border-slate-700 hover:border-violet-300 dark:hover:border-violet-500 transition-colors">
                            <div className="w-10 h-10 rounded-lg overflow-hidden bg-violet-100 dark:bg-violet-900 flex items-center justify-center shrink-0">
                              {organisation.photourl ? (
                                <ImageViewer
                                  src={organisation.photourl}
                                  bucket="bucket-organisation"
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <Building2 className="w-5 h-5 text-violet-600 dark:text-violet-300" />
                              )}
                            </div>
                            <div className="flex-1 min-w-0 space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                                  {organisation.name}
                                </p>
                                <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                              </div>
                              <div className="flex flex-wrap gap-1">
                                {(organisation.serviceoffered || [])
                                  .slice(0, 2)
                                  .map((serviceName) => (
                                    <Badge
                                      key={`${organisation.id}-${serviceName}`}
                                      variant="secondary"
                                      className="text-[10px]"
                                    >
                                      {serviceName}
                                    </Badge>
                                  ))}

                                {(organisation.serviceoffered || []).length >
                                  2 && (
                                  <Badge
                                    variant="secondary"
                                    className="text-[10px]"
                                  >
                                    +
                                    {(organisation.serviceoffered || [])
                                      .length - 2}
                                  </Badge>
                                )}
                              </div>
                            </div>
                          </div>
                        </Link>
                      ))
                    )}
                  </CardContent>
                </CollapsibleContent>
              </Card>
            </Collapsible>

            <Card className="border-0 shadow-sm bg-white dark:bg-slate-800">
              <CardHeader className="py-3 px-4">
                <CardTitle className="text-base flex items-center justify-between gap-2 text-slate-800 dark:text-slate-100">
                  <span className="flex items-center gap-2">
                    <Search className="w-4 h-4 text-emerald-600" />
                    {translate("Search Deceased")}
                  </span>
                  <AdvancedFilters
                    storageKey={`gravedetails-${graveId}`}
                    parameter={[
                      { label: translate("Name"), type: "text", searchColumn: "name" },
                      { label: translate("Date"), type: "date", searchColumn: "date" },
                      { label: translate("Grave Lot"), type: "text", searchColumn: "gravelot" },
                      ...(googleUser?.id
                        ? [
                            {
                              label: translate("Show only my family members"),
                              type: "checkbox",
                              searchColumn: "familyOnly",
                            },
                          ]
                        : []),
                    ]}
                    onApplyFilter={handleApplyFilter}
                  />
                </CardTitle>
              </CardHeader>
            </Card>
            <div className="space-y-4">
              <div className="flex items-center justify-between px-1 border-l-4 border-emerald-500 pl-4">
                <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 tracking-tight">
                  {translate("Deceased List")}
                </h2>
                <Badge
                  variant="secondary"
                  className="bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 border-0 px-3"
                >
                  {filtered.length} {translate("Record")}
                </Badge>
              </div>

              {personsLoading ? (
                <ListCardSkeletonComponent />
              ) : (
                <div className="grid gap-3 min-[1400px]:grid-cols-2">
                  {displayedPersons.map((person) => (
                    <Card
                      key={person.id}
                      className="border-0 shadow-sm hover:shadow-md transition-all overflow-hidden bg-white dark:bg-slate-800 group"
                    >
                      <CardContent className="p-0">
                        <div className="flex items-stretch min-h-[80px] sm:min-h-[90px]">
                          <div className="w-16 sm:w-20 shrink-0 bg-slate-100 dark:bg-slate-700 overflow-hidden flex items-center justify-center">
                            <InitialAvatarImage
                              src={resolveFileUrl(
                                person.photourl,
                                "bucket-dead-person",
                              )}
                              name={person.name}
                              className="w-10 h-10"
                            />
                          </div>
                          <div className="flex-1 p-3 sm:p-4 flex flex-col justify-center min-w-0">
                            <Link
                              to={`${createPageUrl("DeadPersonDetails")}?id=${person.id}`}
                              className="hover:text-emerald-600 transition-colors"
                            >
                              <p className="font-semibold text-sm sm:text-base text-slate-900 dark:text-slate-100 leading-tight truncate mb-0.5">
                                {person.name}
                              </p>

                              <div className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
                                <Calendar className="w-3 h-3 text-emerald-500" />
                                <span className="text-[11px] font-medium">
                                  {person.dateofdeath
                                    ? new Date(
                                        person.dateofdeath,
                                      ).toLocaleDateString("en-GB")
                                    : "-"}
                                </span>
                              </div>
                              {person.gravelot && (
                                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                                  {translate("Grave Lot")}: {person.gravelot}
                                </div>
                              )}
                            </Link>
                          </div>

                          <div className="px-3 py-2 sm:px-4 sm:py-3 flex flex-col justify-center gap-2 min-w-[90px] sm:min-w-[110px] bg-slate-50/80 dark:bg-slate-700/50 border-l border-slate-100 dark:border-slate-700">
                            <DirectionButton
                              latitude={person.latitude || grave.latitude}
                              longitude={person.longitude || grave.longitude}
                            />
                            <ShareButton
                              title={person.name}
                              textMessage={`${translate("Grave Location")} ${person.name}`}
                            />
                            <AddFamilyMemberButton
                              deadPersonId={person.id}
                              compact
                            />
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}

                  {displayedCount < filtered.length && (
                    <div ref={sentinelRef} className="flex justify-center py-4 min-[1400px]:col-span-2">
                      <div className="h-6 w-6 animate-spin rounded-full border-2 border-emerald-400 border-t-transparent" />
                    </div>
                  )}

                  {filtered.length === 0 && (
                    <div className="text-center py-16 bg-white dark:bg-slate-800 rounded-2xl border-2 border-dashed border-slate-100 dark:border-slate-700 min-[1400px]:col-span-2">
                      <div className="bg-slate-50 dark:bg-slate-700 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                        <Search className="w-8 h-8 text-slate-300 dark:text-slate-600" />
                      </div>
                      <p className="text-slate-500 dark:text-slate-400 font-medium">
                        {translate("No deceased records found")}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
