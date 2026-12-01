// @ts-nocheck
// Status pill for Kariah registrations (deathcharitymember.isapproved:
// pending / approved — there is no stored "rejected"), shared by the desktop
// and mobile ManageQariahRegistration pages and MyKariahMosques.
import { translate } from "@/utils/translations";

export const KARIAH_STATUSES = ["pending", "approved"];

const STYLES = {
  pending:
    "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  approved:
    "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
};

export const kariahStatusLabel = (status) =>
  ({
    pending: translate("Pending"),
    approved: translate("Approved"),
  })[status] ?? status;

export default function QariahStatusBadge({ status, className = "" }) {
  return (
    <span
      className={`inline-flex items-center text-xs font-medium px-2 py-0.5 rounded-full ${STYLES[status] ?? ""} ${className}`}
    >
      {kariahStatusLabel(status)}
    </span>
  );
}
