// @ts-nocheck
import { useState } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { useGetDeadPersonById } from "@/mutations/useDeadPersonMutations";
import { useGetGraveServiceByState } from "@/mutations/useOrganisationMutations";
import {
  Building2,
  ChevronRight,
  MapPin,
  HandHeart,
  HelpCircle,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import BackNavigation from "@/components/BackNavigation";
import { calculateAge } from "@/utils/helpers";
import NoDataCardComponent from "@/components/NoDataCardComponent";
import PageLoadingComponent from "@/components/PageLoadingComponent";
import ShareButton from "@/components/ShareButton";
import DirectionButton from "@/components/DirectionButton";
import { translate } from "@/utils/translations";
import { createPageUrl, resolveFileUrl } from "@/utils";
import InitialAvatarImage from "@/components/InitialAvatarImage";
import { ImageViewer } from "@/components/ImageViewer";
import AddFamilyMemberButton from "@/components/AddFamilyMemberButton";
import GoogleSignInDialog from "@/components/GoogleSignInDialog";
import { getStoredGoogleUser } from "@/utils/auth";

export default function DeadPersonDetails() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const personId = Number(searchParams.get("id"));
  const [googleUser, setGoogleUser] = useState(() => getStoredGoogleUser());
  const [suggestLoginOpen, setSuggestLoginOpen] = useState(false);

  const {
    data: deadPersonDetails,
    isLoading,
    isError,
  } = useGetDeadPersonById(personId);

  const graveDetails = deadPersonDetails?.grave;
  const graveState = graveDetails?.state?.trim() || "";

  const {
    data: graveServiceOrganisations = [],
    isLoading: isGraveServiceOrganisationsLoading,
  } = useGetGraveServiceByState(graveState, graveDetails?.organisation?.id ?? null);

  if (isLoading) {
    return <PageLoadingComponent />;
  }

  if (isError || !deadPersonDetails) {
    return (
      <>
        <BackNavigation />
        <NoDataCardComponent isPage />
      </>
    );
  }

  const age = calculateAge(
    deadPersonDetails.dateofbirth,
    deadPersonDetails.dateofdeath,
  );

  const goToSuggestion = (user) => {
    navigate(createPageUrl("SubmitSuggestion"), {
      state: {
        type: "person",
        graveId: graveDetails?.id ?? null,
        graveState: graveDetails?.state ?? null,
        deadpersonId: deadPersonDetails.id,
        googleuserId: user?.id ?? null,
      },
    });
  };

  const handleSuggestClick = () => {
    if (googleUser?.id) {
      goToSuggestion(googleUser);
    } else {
      setSuggestLoginOpen(true);
    }
  };

  return (
    <div className="space-y-3 pb-2 p-1 lg:max-w-6xl lg:mx-auto lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:grid-rows-[auto_auto_auto_1fr] lg:gap-x-6 lg:items-start lg:[&>*:nth-child(-n+2)]:col-span-2">
      <BackNavigation
        title={deadPersonDetails.name}
        rightAction={
          <button
            type="button"
            onClick={handleSuggestClick}
            title={translate("Suggest a correction")}
            className="w-9 h-9 flex items-center justify-center rounded-full text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 active:opacity-70 shrink-0"
          >
            <HelpCircle className="w-5 h-5" />
          </button>
        }
      />

      <GoogleSignInDialog
        open={suggestLoginOpen}
        onOpenChange={setSuggestLoginOpen}
        message={translate(
          "Please sign in with Google to suggest a correction for this record.",
        )}
        onLoginSuccess={(user) => {
          setGoogleUser(user);
          goToSuggestion(user);
        }}
      />

      <Card className="border-0 shadow-sm dark:bg-gray-800 lg:col-start-1 lg:row-start-3 lg:row-span-2 lg:sticky lg:top-6 lg:last:col-span-2 lg:last:w-full lg:last:max-w-xl lg:last:justify-self-center">
        <CardContent className="p-4 space-y-4 lg:p-6">
          <div className="flex justify-center">
            <InitialAvatarImage
              src={resolveFileUrl(deadPersonDetails.photourl, "bucket-dead-person")}
              name={deadPersonDetails.name}
              className="w-32 h-32"
            />
          </div>
          <div className="space-y-3">
            <div className="flex justify-between gap-4">
              {deadPersonDetails.dateofbirth && (
                <div>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {translate("Date of Birth")}
                  </p>
                  <p className="text-sm font-medium dark:text-white">
                    {new Date(deadPersonDetails.dateofbirth).toLocaleDateString(
                      "ms-MY",
                    )}
                  </p>
                </div>
              )}
              <div className="mr-4">
                {deadPersonDetails.dateofdeath && (
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {translate("Date of Death")}
                    </p>
                    <p className="text-sm font-medium dark:text-white">
                      {new Date(
                        deadPersonDetails.dateofdeath,
                      ).toLocaleDateString("ms-MY")}
                      {age && ` (${age} tahun)`}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {deadPersonDetails.biography && (
              <div>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {translate("Biography")}
                </p>
                <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                  {deadPersonDetails.biography}
                </p>
              </div>
            )}

            {(deadPersonDetails.heirname || deadPersonDetails.heirphoneno) && (
              <div className="pt-2 border-t dark:border-gray-700">
                <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                  {translate("Next of Kin")}
                </p>
                {deadPersonDetails.heirname && (
                  <p className="text-sm font-medium dark:text-white">
                    {deadPersonDetails.heirname}
                  </p>
                )}
                {deadPersonDetails.heirphoneno && (
                  <p className="text-sm text-gray-600 dark:text-gray-300">
                    {deadPersonDetails.heirphoneno}
                  </p>
                )}
              </div>
            )}
          </div>

          {deadPersonDetails.latitude && deadPersonDetails.longitude && (
            <div className="flex gap-2 pt-2 border-t dark:border-gray-700">
              <DirectionButton
                addClass="flex-1"
                latitude={deadPersonDetails.latitude}
                longitude={deadPersonDetails.longitude}
              />
              <ShareButton
                addClass="flex-1"
                title={deadPersonDetails?.name || "Name"}
                textMessage={`Name: ${deadPersonDetails?.name || ""}`}
              />
            </div>
          )}

          <div className="flex flex-col gap-2 pt-2 border-t dark:border-gray-700">
            <AddFamilyMemberButton deadPersonId={deadPersonDetails.id} />
            <Button
              type="button"
              variant="outline"
              className="w-full dark:bg-gray-700 dark:border-gray-600 dark:text-gray-100 dark:hover:bg-gray-600"
              onClick={() =>
                navigate(
                  `${createPageUrl("ChooseTahfizForTahlil")}?deadpersonId=${deadPersonDetails.id}`,
                )
              }
            >
              <HandHeart className="w-4 h-4 mr-2" />
              {translate("Request Tahlil")}
            </Button>
          </div>
        </CardContent>
      </Card>

      {graveDetails && (
        <Card className="border-0 shadow-sm dark:bg-gray-800 lg:col-start-2 lg:row-start-3">
          <CardContent className="p-3 lg:p-4">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">
              {translate("Grave Location")}
            </h2>

            <div className="flex items-center gap-3 p-2 rounded-lg bg-gray-50 dark:bg-gray-700 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 transition-colors mb-2">
              <div className="w-10 h-10 rounded-lg bg-teal-100 dark:bg-teal-900 flex items-center justify-center">
                <MapPin className="w-5 h-5 text-teal-600 dark:text-teal-300" />
              </div>
              <div>
                <p className="font-medium text-sm dark:text-white">
                  {graveDetails.name}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {graveDetails.state}
                </p>
                {deadPersonDetails.gravelot && (
                  <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                    {translate("Grave Lot")}: {deadPersonDetails.gravelot}
                  </p>
                )}
              </div>
            </div>

            {graveDetails.latitude && graveDetails.longitude && (
              <div className="flex gap-2 pt-2 border-t dark:border-gray-700">
                <DirectionButton
                  addClass="flex-1"
                  latitude={graveDetails.latitude}
                  longitude={graveDetails.longitude}
                />
                <ShareButton
                  addClass="flex-1"
                  title={graveDetails?.name || "Grave"}
                  textMessage={`Lokasi Kubur: ${graveDetails?.name || ""}`}
                />
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {graveDetails && (
        <Card className="border-0 shadow-sm dark:bg-gray-800 lg:col-start-2 lg:row-start-4">
          <CardContent className="p-3 space-y-3 lg:p-4">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
              {translate("Grave Services")}
            </h2>

            {isGraveServiceOrganisationsLoading ? (
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {translate("Loading...")}
              </p>
            ) : graveServiceOrganisations.length === 0 ? (
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {translate(
                  "No grave service organisations available in this state",
                )}
              </p>
            ) : (
              <div className="space-y-2 xl:space-y-0 xl:grid xl:grid-cols-2 xl:gap-2">
                {graveServiceOrganisations.map((organisation) => (
                  <Link
                    key={organisation.id}
                    to={`${createPageUrl("OrganisationDetails")}?id=${organisation.id}&deadpersonId=${personId}`}
                    className="block"
                  >
                    <Card className="border border-gray-100 dark:border-gray-700 shadow-none hover:border-violet-300 dark:hover:border-violet-500 transition-colors dark:bg-gray-700/40 lg:h-full">
                      <CardContent className="p-3">
                        <div className="flex items-start gap-3">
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
                              <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                                {organisation.name}
                              </p>
                              <ChevronRight className="w-4 h-4 text-gray-400 shrink-0" />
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
                                  {(organisation.serviceoffered || []).length -
                                    2}
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
