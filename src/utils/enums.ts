import L from "leaflet";

export const LANG = ["en", "ms", "ar"];

export type Coordinates = {
  latitude: number;
  longitude: number;
};

export const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export const PIE_COLORS = [
  "#059669",
  "#2563eb",
  "#d97706",
  "#7c3aed",
  "#e11d48",
  "#0ea5e9",
  "#84cc16",
  "#f97316",
];

export const DONATION_AMOUNTS = [5, 10, 20, 50];

export const HIJRI_MONTHS = [
  "Muharram",
  "Safar",
  "Rabi' al-Awwal",
  "Rabi' al-Thani",
  "Jumada al-Awwal",
  "Jumada al-Thani",
  "Rajab",
  "Sha'ban",
  "Ramadan",
  "Shawwal",
  "Dhul-Qi'dah",
  "Dhul-Hijjah",
];

export const STATES_MY = [
  "Johor",
  "Kedah",
  "Kelantan",
  "Melaka",
  "Negeri Sembilan",
  "Pahang",
  "Perak",
  "Perlis",
  "Pulau Pinang",
  "Sabah",
  "Sarawak",
  "Selangor",
  "Terengganu",
  "Kuala Lumpur",
  "Putrajaya",
  "Labuan",
];

export const normalizeState = (stateFromUrl) => {
  if (!stateFromUrl) return "nearby";

  return (
    STATES_MY.find((s) => s.toLowerCase() === stateFromUrl.toLowerCase()) ||
    "nearby"
  );
};

const defaultSurahId = 1;
export const QURAN_API = `https://alquran-api.pages.dev/api/quran/surah/${defaultSurahId}`;

export const SURAH_DATA = {
  1: {
    audio: {
      1: {
        reciter: "Mishary Rashid Al-Afasy",
        url: "https://server8.mp3quran.net/afs/001.mp3",
      },
      2: {
        reciter: "Abu Bakr Al-Shatri",
        url: "https://server11.mp3quran.net/shatri/001.mp3",
      },
      3: {
        reciter: "Nasser Al-Qatami",
        url: "https://server6.mp3quran.net/qtm/001.mp3",
      },
      4: {
        reciter: "Yasser Al-Dosari",
        url: "https://server11.mp3quran.net/yasser/001.mp3",
      },
    },
  },
  36: {
    audio: {
      1: {
        reciter: "Mishary Rashid Al-Afasy",
        url: "https://server8.mp3quran.net/afs/036.mp3",
      },
      2: {
        reciter: "Abu Bakr Al-Shatri",
        url: "https://server11.mp3quran.net/shatri/036.mp3",
      },
      3: {
        reciter: "Nasser Al-Qatami",
        url: "https://server6.mp3quran.net/qtm/036.mp3",
      },
      4: {
        reciter: "Yasser Al-Dosari",
        url: "https://server11.mp3quran.net/yasser/036.mp3",
      },
    },
  },
  112: {
    audio: {
      1: {
        reciter: "Mishary Rashid Al-Afasy",
        url: "https://server8.mp3quran.net/afs/112.mp3",
      },
      2: {
        reciter: "Abu Bakr Al-Shatri",
        url: "https://server11.mp3quran.net/shatri/112.mp3",
      },
      3: {
        reciter: "Nasser Al-Qatami",
        url: "https://server6.mp3quran.net/qtm/112.mp3",
      },
      4: {
        reciter: "Yasser Al-Dosari",
        url: "https://server11.mp3quran.net/yasser/112.mp3",
      },
    },
  },
  113: {
    audio: {
      1: {
        reciter: "Mishary Rashid Al-Afasy",
        url: "https://server8.mp3quran.net/afs/113.mp3",
      },
      2: {
        reciter: "Abu Bakr Al-Shatri",
        url: "https://server11.mp3quran.net/shatri/113.mp3",
      },
      3: {
        reciter: "Nasser Al-Qatami",
        url: "https://server6.mp3quran.net/qtm/113.mp3",
      },
      4: {
        reciter: "Yasser Al-Dosari",
        url: "https://server11.mp3quran.net/yasser/113.mp3",
      },
    },
  },
  114: {
    audio: {
      1: {
        reciter: "Mishary Rashid Al-Afasy",
        url: "https://server8.mp3quran.net/afs/114.mp3",
      },
      2: {
        reciter: "Abu Bakr Al-Shatri",
        url: "https://server11.mp3quran.net/shatri/114.mp3",
      },
      3: {
        reciter: "Nasser Al-Qatami",
        url: "https://server6.mp3quran.net/qtm/114.mp3",
      },
      4: {
        reciter: "Yasser Al-Dosari",
        url: "https://server11.mp3quran.net/yasser/114.mp3",
      },
    },
  },
};

export const RECITERS = [
  { id: 1, reciter: "Mishary Rashid Al-Afasy" },
  { id: 2, reciter: "Abu Bakr Al-Shatri" },
  { id: 3, reciter: "Nasser Al-Qatami" },
  { id: 4, reciter: "Yasser Al-Dosari" },
];

export const SURAH_LIST = [
  { id: 1, label: "Al-Fatihah" },
  { id: 36, label: "Yasin" },
  { id: 112, label: "Al-Ikhlas" },
  { id: 113, label: "Al-Falaq" },
  { id: 114, label: "An-Nas" },
];

export const getServiceLabel = (value: string) => {
  return value;
};

export const getServiceLabels = (values: string[] = []) => {
  return values.map((v) => getServiceLabel(v)).join(", ");
};

export const ACTION_MAPS = {
  create: "Created Successfully",
  upload: "Upload Successfully",
  save: "Saved Successfully",
  edit: "Edited Successfully",
  update: "Edited Successfully",
  delete: "Deleted Successfully",
  approve: "Approved Successfully",
  deny: "Denied Successfully",
  import: "Imported Successfully",
} as const;

export const ACTION_FAILURE_MAPS = {
  create: "Creation Failed",
  upload: "Upload Failed",
  save: "Saved Failed",
  edit: "Edit Failed",
  update: "Edit Failed",
  delete: "Deletion Failed",
  approve: "Approval Failed",
  deny: "Denial Failed",
  import: "Import Failed",
} as const;

export enum ActiveInactiveStatus {
  ACTIVE = "active",
  INACTIVE = "inactive",
}

export enum GraveStatus {
  ACTIVE = "active",
  FULL = "full",
  MAINTENANCE = "maintenance",
}

export enum ApprovalStatus {
  PENDING = "pending",
  APPROVED = "approved",
  REJECTED = "rejected",
}

export enum VerificationStatus {
  PENDING = "pending",
  VERIFIED = "verified",
  REJECTED = "rejected",
}

export enum TahlilStatus {
  PENDING = "pending",
  COMPLETED = "completed",
  ACCEPTED = "accepted",
  REJECTED = "rejected",
}

export const paymentStatus = {
  "1": "Success",
  "2": "Pending",
  "3": "Unsuccessful",
  "01": "Success",
  "02": "Pending",
  "03": "Unsuccessful",
};

export const ACCEPTED_UPLOAD_TYPES = ".csv,.xlsx,.xls";

export const SST_PERCENTAGE = 0.06;
export const PLATFORM_FEE = 2;
// Donation fee breakdown: RM1.25 for Billplz.
export const PLATFORM_DONATION_FEE = 1.5;
export const SERVICE_FEE = 3;

export const ORG_SERVICE_FEE = 0.05;
export const ORG_SHARE = 0.95;

export enum WaqfCategory {
  EDUCATION = "Education",
  MOSQUE = "Mosque",
  HEALTHCARE = "Healthcare",
  ORPHANS = "Orphans",
  WATER = "Water",
  GENERALCHARITY = "General Charity",
}

export enum ProjectStatus {
  PLANNED = "Planned",
  ONGOING = "Ongoing",
  COMPLETED = "Completed",
  ONHOLD = "On Hold",
}

export enum WaqfType {
  CASH = "Cash Waqf",
  PROPERTY = "Property Waqf",
  ASSET = "Asset Waqf",
}

export enum ClaimStatus {
  PENDING = "Pending",
  APPROVED = "Approved",
  PAID = "Paid",
}

export enum QuotationStatus {
  PENDING = "pending",
  COMPLETED = "completed",
  REJECTED = "rejected",
}

export enum JenazahCaseStatus {
  PENDING = "pending",
  ONGOING = "ongoing",
  CLOSED = "closed",
  REJECTED = "rejected",
}

export enum FamilyRelation {
  FATHER = "father",
  MOTHER = "mother",
  GRANDFATHER = "grandfather",
  GRANDMOTHER = "grandmother",
  SPOUSE = "spouse",
  SIBLING = "sibling",
  SON = "son",
  DAUGHTER = "daughter",
  UNCLE = "uncle",
  AUNT = "aunt",
  OTHER = "other",
}

// translate() keys for each FamilyRelation (family tree + kariah family members)
export const FAMILY_RELATION_LABEL_KEYS: Record<FamilyRelation, string> = {
  [FamilyRelation.FATHER]: "Father",
  [FamilyRelation.MOTHER]: "Mother",
  [FamilyRelation.GRANDFATHER]: "Grandfather",
  [FamilyRelation.GRANDMOTHER]: "Grandmother",
  [FamilyRelation.SPOUSE]: "Spouse",
  [FamilyRelation.SIBLING]: "Sibling",
  [FamilyRelation.SON]: "Son",
  [FamilyRelation.DAUGHTER]: "Daughter",
  [FamilyRelation.UNCLE]: "Uncle",
  [FamilyRelation.AUNT]: "Aunt",
  [FamilyRelation.OTHER]: "Other",
};

export const QUOTATION_OVERDUE_DAYS = 7;

// ─── Inventory Module ─────────────────────────────────────────────────────────

export enum InventoryItemCategory {
  PERSEDIAAN_JENAZAH = "Persediaan Jenazah",
  PEMBERSIHAN = "Pembersihan",
  MEDICAL_ASET = "Medical & Aset",
}

export enum InventoryItemType {
  ONE_TIME = "CONSUMABLE",
  REUSABLE = "REUSABLE",
}

export enum InventoryUnitType {
  PCS = "pcs",
  SET = "set",
  BOX = "box",
  UNIT = "unit",
}

export enum InventoryItemStatus {
  AVAILABLE = "AVAILABLE",
  LOW_STOCK = "LOW_STOCK",
  OUT_OF_STOCK = "OUT_OF_STOCK",
  IN_USE = "IN_USE",
  MISSING = "MISSING",
  MAINTENANCE = "MAINTENANCE",
}

export enum InventoryPackageGenderType {
  MALE = "MALE",
  FEMALE = "FEMALE",
  ANY = "ANY",
}

export enum InventoryPackageAgeGroup {
  BABY = "BABY",
  CHILD = "CHILD",
  ADULT = "ADULT",
}

export enum InventoryPackageHealthCondition {
  NORMAL = "NORMAL",
  INFECTIOUS = "INFECTIOUS",
  SPECIAL = "SPECIAL",
}

export enum InventoryPackageBodySize {
  SMALL = "SMALL",
  MEDIUM = "MEDIUM",
  LARGE = "LARGE",
}

export enum InventoryTransactionType {
  STOCK_IN = "STOCK_IN",
  STOCK_OUT = "STOCK_OUT",
  RETURN = "RETURN",
  ADJUSTMENT = "ADJUSTMENT",
}

export enum InventoryTransactionSource {
  RESTOCK = "RESTOCK",
  RETURN = "RETURN",
  MANUAL = "MANUAL",
  KES = "KES",
  AUDIT = "AUDIT",
}

export enum CheckSessionStatus {
  IN_PROGRESS = "IN_PROGRESS",
  COMPLETED = "COMPLETED",
}

export enum CheckDetailResult {
  MATCH = "MATCH",
  MISSING = "MISSING",
  OVER_COUNT = "OVER_COUNT",
}

export enum CheckItemCondition {
  GOOD = "GOOD",
  DAMAGED = "DAMAGED",
}

export enum CheckReusableStatus {
  AVAILABLE = "AVAILABLE",
  IN_USE = "IN_USE",
  MISSING = "MISSING",
  MAINTENANCE = "MAINTENANCE",
}
export const ROLE_TYPE = {
  mosque: {
    PenggaliKubur: "Penggali Kubur",
    Petugas: "Petugas Pengurusan Jenazah",
  }
}

export const CARE_SCENARIOS = [
  { value: "home_home", label: "Di Rumah — Mandi & Solat di Rumah" },
  { value: "home_mosque", label: "Di Rumah — Mandi & Solat di Masjid" },
  { value: "hospital_hospital", label: "Di Hospital — Mandi & Solat di Hospital" },
  { value: "hospital_mosque", label: "Di Hospital — Mandi & Solat di Masjid" },
  { value: "hospital_home", label: "Di Hospital — Mandi & Solat di Rumah" },
  { value: "other", label: "Lain-lain (Nyatakan Sendiri)" },
];

export function getCareScenarioKind(careScenario) {
  if (careScenario === "other") return "other";
  if (careScenario?.startsWith("home")) return "home";
  if (careScenario?.startsWith("hospital")) return "hospital";
  return null;
}
