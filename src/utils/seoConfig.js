// Per-route <title> / meta description for search engines, applied by components/SeoMeta.jsx.
//
// These are crawler metadata, not UI copy, so they are deliberately NOT passed through
// translate(): a search result must show the same title whatever language the visitor (or
// crawler) last picked. Malay first (the app's default locale and how most users search), with
// the English search terms ("kubur app", "burial guidance") folded in.
//
// Keys are the exact route paths. Only routes listed here get a canonical URL; anything else
// (detail pages with ?id=, admin screens) falls back to the defaults with no canonical.
// Keep in step with public/sitemap.xml.

export const SITE_URL = "https://qubur.mycesgroup.com";

export const DEFAULT_SEO = {
  title: "QubuR – Kubur App Malaysia: Cari Kubur, Panduan Jenazah & Tahlil",
  description:
    "QubuR (Qubur) ialah aplikasi kubur percuma di Malaysia: cari kubur, imbas QR batu nisan, panduan pengurusan jenazah (mandi, kafan, solat jenazah, pengebumian), kecemasan jenazah, tahlil, derma dan waktu solat. Free Muslim grave finder & burial guidance app.",
};

const t = (title) => `${title} | QubuR`;

export const ROUTE_SEO = {
  "/": DEFAULT_SEO,
  "/BurialGuidance": {
    title: t("Panduan Pengurusan Jenazah – Mandi, Kafan, Solat Jenazah & Pengebumian"),
    description:
      "Panduan pengurusan jenazah langkah demi langkah dengan gambar dan audio: cara mandi jenazah, kafan, solat jenazah dan pengebumian, untuk jenazah lelaki dan wanita. Islamic funeral & burial guidance based on JAKIM and Jabatan Mufti Selangor.",
  },
  "/JenazahEmergencyRequest": {
    title: t("Kecemasan Jenazah – Minta Bantuan Pengurusan Jenazah"),
    description:
      "Berlaku kematian? Hantar permohonan kecemasan jenazah kepada pasukan pengurusan jenazah berdekatan melalui QubuR. Request urgent Muslim funeral help near you in Malaysia.",
  },
  "/SearchGrave": {
    title: t("Cari Kubur – Carian Kubur & Tanah Perkuburan Islam"),
    description:
      "Cari kubur mengikut nama si mati, nombor kubur atau lokasi, dan dapatkan arah ke tanah perkuburan. Find a Muslim grave in Malaysia by name, grave number or location.",
  },
  "/ScanQR": {
    title: t("Imbas QR Batu Nisan"),
    description:
      "Imbas kod QR pada batu nisan atau papan maklumat untuk membuka maklumat kubur dengan segera. Scan a gravestone QR code to open the grave record.",
  },
  "/MapView": {
    title: t("Peta Tanah Perkuburan, Masjid & Pusat Tahfiz"),
    description:
      "Lihat tanah perkuburan, masjid dan pusat tahfiz berdekatan di peta. Map of cemeteries, mosques and tahfiz centres near you.",
  },
  "/SearchMosque": {
    title: t("Cari Masjid"),
    description:
      "Cari masjid berdekatan, lihat maklumat kariah, aktiviti dan derma. Find a mosque near you in Malaysia.",
  },
  "/SearchTahfiz": {
    title: t("Cari Pusat Tahfiz"),
    description:
      "Cari pusat tahfiz untuk tahlil dan derma. Find a tahfiz centre for tahlil and donations.",
  },
  "/SearchTahlil": {
    title: t("Mohon Tahlil – Pilih Pusat Tahfiz Berdekatan"),
    description:
      "Pilih pusat tahfiz berdekatan untuk memohon bacaan tahlil bagi arwah. Choose a nearby tahfiz centre to request tahlil.",
  },
  "/SearchWaqf": {
    title: t("Projek Wakaf"),
    description: "Cari dan sertai projek wakaf masjid dan organisasi. Find waqf projects to support.",
  },
  "/SearchHeritage": {
    title: t("Tapak Warisan Islam"),
    description: "Terokai tapak warisan Islam di Malaysia. Explore Islamic heritage sites in Malaysia.",
  },
  "/TahlilRequestPage": {
    title: t("Permohonan Tahlil Dalam Talian"),
    description:
      "Mohon bacaan tahlil untuk arwah di pusat tahfiz, bayar dalam talian dan tonton secara langsung. Request tahlil online for the deceased.",
  },
  "/CheckTahlilStatus": {
    title: t("Semak Status Tahlil"),
    description: "Semak status permohonan tahlil dengan nombor rujukan. Check your tahlil request status.",
  },
  "/CheckServiceStatus": {
    title: t("Semak Status Perkhidmatan"),
    description:
      "Semak status permohonan perkhidmatan kubur dengan nombor rujukan. Check your grave service request status.",
  },
  "/DonationPage": {
    title: t("Derma Masjid & Pusat Tahfiz"),
    description:
      "Derma kepada masjid, organisasi dan pusat tahfiz melalui FPX atau kad. Donate to mosques and tahfiz centres online.",
  },
  "/UserKariahRegistration": {
    title: t("Pendaftaran Ahli Kariah"),
    description:
      "Daftar sebagai ahli kariah masjid anda atau semak status keahlian. Register as a member of your mosque kariah.",
  },
  "/OrganisationQuickRegister": {
    title: t("Daftar Organisasi – Sistem Pengurusan Kubur Digital"),
    description:
      "Untuk masjid, pengurusan tanah perkuburan dan pusat tahfiz: pemetaan kubur, rekod jenazah, khairat kematian, tahlil, derma dan inventori. Digital grave management for mosques and cemeteries.",
  },
  "/PrayerTimes": {
    title: t("Waktu Solat Hari Ini"),
    description: "Waktu solat mengikut lokasi anda di Malaysia. Prayer times for your location.",
  },
  "/SurahPage": {
    title: t("Surah Al-Quran – Yasin, Al-Fatihah & Lain-lain"),
    description:
      "Baca surah Al-Quran dengan teks Arab, transliterasi dan terjemahan. Read Quran surahs with transliteration and translation.",
  },
  "/DailyDua": {
    title: t("Doa Harian & Zikir"),
    description:
      "Koleksi doa harian, zikir pagi, petang dan selepas solat. Daily dua and dhikr collection.",
  },
  "/Asmaulhusna": {
    title: t("Asmaul Husna – 99 Nama Allah"),
    description: "99 nama Allah beserta maksud. The 99 names of Allah with meanings.",
  },
  "/Tasbih": {
    title: t("Tasbih Digital"),
    description: "Kira zikir dengan tasbih digital. Digital tasbih dhikr counter.",
  },
  "/IslamicCalendar": {
    title: t("Kalendar Islam (Hijrah)"),
    description: "Tarikh Hijrah dan peristiwa penting Islam sepanjang tahun. Hijri calendar and Islamic events.",
  },
  "/RukunIslam": {
    title: t("Rukun Islam"),
    description: "Panduan lima Rukun Islam beserta penerangan. A guide to the Five Pillars of Islam.",
  },
  "/FAQ": {
    title: t("Soalan Lazim (FAQ)"),
    description:
      "Soalan lazim tentang QubuR: cari kubur, imbas QR, tahlil, derma, khairat kematian dan kecemasan jenazah. Frequently asked questions.",
  },
  "/UserManual": {
    title: t("Manual Pengguna"),
    description: "Cara menggunakan aplikasi QubuR langkah demi langkah. QubuR user manual.",
  },
  "/SubmitSuggestion": {
    title: t("Hantar Cadangan"),
    description: "Hantar cadangan atau laporkan pembetulan maklumat kubur. Send a suggestion or correction.",
  },
  "/PrivacyPolicy": {
    title: t("Dasar Privasi"),
    description: "Dasar privasi QubuR. QubuR privacy policy.",
  },
  "/TermsAndConditions": {
    title: t("Terma & Syarat"),
    description: "Terma dan syarat penggunaan QubuR. QubuR terms and conditions.",
  },
};
