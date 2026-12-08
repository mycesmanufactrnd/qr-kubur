// @ts-nocheck
// Short walkthroughs shown on the REAL page when the user taps "Show me" in the welcome
// tour (UserDashboard). Keyed by page name. Each page marks its parts with
// data-tour="..."; a step whose target isn't on screen (empty list, no GPS…) is skipped.
// Only describe what the page actually does.
import { Building2, Camera, CheckCircle2, CreditCard, Heart, MapPin, Receipt, UserRound } from "lucide-react";
import { translate as L } from "@/utils/translations";

/** A sample list card, for pages that start empty for a new user. */
function SampleCard({ title, sub }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-100 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/40 p-2.5">
      <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-emerald-600 to-teal-500 shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 truncate">{title}</p>
        <p className="text-[11px] text-slate-400 flex items-center gap-1">
          <MapPin className="w-3 h-3" />
          {sub}
        </p>
      </div>
      <Heart className="w-4 h-4 fill-red-400 text-red-400 shrink-0" />
    </div>
  );
}

/** Dummy organisation with its grave services, one ticked: how choosing a service looks. */
function SampleOrgServices() {
  const services = [
    { name: L("Grave Cleaning"), price: "50.00", selected: true },
    { name: L("Tombstone Installation"), price: "350.00", selected: false },
  ];
  return (
    <div className="rounded-xl border border-slate-100 dark:border-slate-700 overflow-hidden">
      <div className="flex items-center gap-2.5 px-3 py-2.5 bg-gradient-to-r from-violet-500 to-indigo-600 text-white">
        <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center shrink-0">
          <Building2 className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <p className="text-xs font-bold truncate">{L("Sample Grave Services")}</p>
          <p className="text-[10px] text-white/80 flex items-center gap-1">
            <MapPin className="w-2.5 h-2.5" />
            Selangor
          </p>
        </div>
      </div>
      <div className="p-2.5 space-y-1.5 bg-white dark:bg-slate-800">
        {services.map((s) => (
          <div
            key={s.name}
            className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 ${
              s.selected
                ? "border-violet-400 bg-violet-50 dark:bg-violet-900/20"
                : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/40"
            }`}
          >
            <span
              className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                s.selected ? "border-violet-500 bg-violet-500" : "border-slate-300"
              }`}
            >
              {s.selected && <CheckCircle2 className="w-3 h-3 text-white" />}
            </span>
            <span className="flex-1 text-[11px] font-medium text-slate-700 dark:text-slate-200 truncate">{s.name}</span>
            <span className={`text-[11px] font-bold ${s.selected ? "text-violet-600" : "text-slate-500"}`}>RM {s.price}</span>
          </div>
        ))}
        <div className="h-8 rounded-lg bg-gradient-to-r from-violet-600 to-purple-500 text-white text-[11px] font-semibold flex items-center justify-center">
          {L("Get Quotation")} (1 {L("selected")})
        </div>
      </div>
    </div>
  );
}

/** What happens after Get Quotation (OrganisationDetails' quotation dialog), in four steps. */
function QuotationSteps() {
  const steps = [
    { icon: UserRound, title: L("Fill in your details"), sub: L("Name, email and phone number.") },
    { icon: Receipt, title: L("Check the total"), sub: L("Service price plus the maintenance fee.") },
    { icon: Camera, title: L("Upload a photo of the location"), sub: L("Add a short description if needed.") },
    { icon: CreditCard, title: L("Pay online"), sub: L("Keep the reference number to check the status.") },
  ];
  return (
    <ol className="relative space-y-2 before:absolute before:left-[15px] before:top-4 before:bottom-4 before:w-px before:bg-violet-100 dark:before:bg-violet-900">
      {steps.map(({ icon: Icon, title, sub }, i) => (
        <li key={title} className="relative flex items-start gap-2.5">
          <span className="relative w-8 h-8 rounded-full bg-violet-50 dark:bg-violet-900/30 border border-violet-100 dark:border-violet-800 flex items-center justify-center shrink-0">
            <Icon className="w-3.5 h-3.5 text-violet-600 dark:text-violet-300" />
            <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-violet-600 text-white text-[9px] font-bold flex items-center justify-center">
              {i + 1}
            </span>
          </span>
          <div className="min-w-0 pt-0.5">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">{title}</p>
            <p className="text-[11px] text-slate-400 leading-snug">{sub}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function getPageTour(id) {
  const tours = {
    SearchTahlil: [
      {
        id: "intro",
        title: L("Request Tahlil"),
        body: L("Find a tahfiz centre that offers tahlil and send it a request."),
      },
      { id: "filter", target: "tahlil-filter", title: L("Search and filter"), body: L("Filter by name, address or state.") },
      {
        id: "card",
        target: "tahlil-card",
        title: L("Tahfiz centre"),
        body: L("Tap Request Tahlil to fill in the request. You can also call the centre or get directions."),
      },
    ],
    GraveService: [
      {
        id: "location",
        target: "grave-service-location",
        title: L("Choose a location"),
        body: L("Pick the state, then the cemetery."),
      },
      {
        id: "list",
        target: "grave-service-list",
        title: L("Available Grave Services"),
        body: L("Organisations serving that cemetery are listed with their services. Tap one to see details and request a quotation."),
      },
      {
        id: "choose",
        title: L("Choose a service"),
        body: L("The organisation's page lists its services and prices. Tick the ones you need, then tap Get Quotation."),
        preview: <SampleOrgServices />,
      },
      {
        id: "quotation",
        title: L("How a quotation works"),
        body: L("After you tap Get Quotation:"),
        preview: <QuotationSteps />,
      },
    ],
    OrganisationDetails: [
      {
        id: "intro",
        title: L("Organisation details"),
        body: L("See the services this organisation offers, where it is and how to contact it."),
      },
      {
        id: "actions",
        target: "org-actions",
        title: L("Direction"),
        body: L("Get directions to the organisation. Some organisations also accept donations here."),
      },
      {
        id: "services",
        target: "org-services",
        title: L("Services Offered"),
        body: L("Services and their prices. When you open this page from Grave Service, tick the ones you need and tap Get Quotation."),
      },
      {
        id: "quotation",
        title: L("How a quotation works"),
        body: L("After you tap Get Quotation:"),
        preview: <QuotationSteps />,
      },
      { id: "location", target: "org-location", title: L("Location"), body: L("See where it is on the map.") },
      {
        id: "contact",
        target: "org-contact",
        title: L("Contact Information"),
        body: L("Call, email or visit the organisation's website."),
      },
    ],
    Favorites: [
      {
        id: "tabs",
        target: "favorites-tabs",
        title: L("Your favourites"),
        body: L("Graves, mosques and tahfiz centres you save are kept here, on this device."),
      },
      {
        id: "how",
        title: L("Save a favourite"),
        body: L("Tap the heart on any grave, mosque or tahfiz card. It will then appear here."),
        preview: <SampleCard title={L("Sample Mosque")} sub="Selangor" />,
      },
    ],
    MapView: [
      { id: "filters", target: "map-filters", title: L("Show or hide"), body: L("Tap Mosque, Grave or Tahfiz to show or hide them on the map.") },
      { id: "state", target: "map-state", title: L("Change state"), body: L("Pick a state to load its places.") },
      { id: "map", target: "map-area", title: L("The map"), body: L("Tap a marker to see the place's details.") },
    ],
    StatusCheck: [
      {
        id: "tabs",
        target: "status-tabs",
        title: L("Choose what to check"),
        body: L("Tahlil requests, grave services or funeral management requests."),
      },
      {
        id: "search",
        target: "status-search",
        title: L("Enter your reference number"),
        body: L("Use the reference number you received after applying, then tap search."),
      },
    ],
    SearchGrave: [
      { id: "filter", target: "grave-filter", title: L("Find a cemetery"), body: L("Search cemeteries by name or state. The nearest are shown first.") },
      {
        id: "card",
        target: "grave-card",
        title: L("Cemetery"),
        body: L("Tap a cemetery to see its details and the deceased buried there. Tap the heart to save it."),
      },
    ],
    ScanQR: [
      {
        id: "open",
        target: "scan-open",
        title: L("Scan a grave's QR code"),
        body: L("Tap Open Camera and point it at the QR code on the grave marker."),
      },
      {
        id: "how",
        target: "scan-howto",
        title: L("How it works"),
        body: L("The cemetery and the deceased's details appear automatically after scanning."),
      },
    ],
    DonationPage: [
      {
        id: "recipient",
        target: "donation-recipient",
        title: L("Donation Recipient"),
        body: L("A nearby mosque or tahfiz centre is chosen for you. Tap Change to pick another."),
      },
      { id: "method", target: "donation-method", title: L("Payment Method"), body: L("Choose how you want to pay.") },
      { id: "amount", target: "donation-amount", title: L("Total Donations"), body: L("Pick an amount or type your own.") },
      {
        id: "submit",
        target: "donation-submit",
        title: L("Donate"),
        body: L("Your details are optional. Submit to continue to payment."),
      },
    ],
  };
  return tours[id] ?? null;
}
