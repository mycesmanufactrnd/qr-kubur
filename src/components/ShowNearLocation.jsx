import { translate } from "@/utils/translations";
import { MapPin } from "lucide-react";
import { useLocationContext } from "@/providers/LocationProvider";

// What the list below is sorted by: distance from the user, or — without a GPS
// position — one state (`state` = the state being listed; defaults to the user's /
// the default state).
export default function ShowNearLocation({ className = "", state }) {
  const { userLocation, userState } = useLocationContext();
  const listedState = state || userState;
  const label = userLocation || !listedState
    ? translate("Showing near your location")
    : translate("Location off · showing {state}").replace("{state}", listedState);
  return (
    <div className={`flex items-center gap-2 text-sm text-stone-500 my-8 ${className}`}>
        <MapPin className="w-4 h-4 text-emerald-500" />
        <span>{label}</span>
    </div>
  );
}
