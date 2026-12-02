// @ts-nocheck
// Kariah registration slip. Two sources:
// - deathCharityMember.getMyKariah (id, name, approval, dates, mosque) — the
//   full slip, on MyKariahMosques and on the IC search card when the IC is the
//   signed-in account's own member (the caller adds the IC it already has).
// - the public IC search (approval, mosque) plus the IC the user typed — no
//   id, name or date, for anyone else's IC. The IC is masked: a PDF gets
//   forwarded, and the last 4 digits are enough for the mosque to match it.
// - a family member (relationship set): also "Hubungan" and "Ahli Utama"
//   (parentName, the main member who registered them).
import { createBrandedPdf } from "./ReceiptTemplate";
import { FAMILY_RELATION_LABEL_KEYS } from "@/utils/enums";
import ms from "@/i18n/ms.json";

const maskIc = (icnumber) => {
  const digits = String(icnumber).replace(/\D/g, "");
  return digits.length === 12 ? `XXXXXX-XX-${digits.slice(8)}` : null;
};

const formatDate = (value) => {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime())
    ? date.toLocaleDateString("ms-MY", { dateStyle: "medium", timeZone: "Asia/Kuala_Lumpur" })
    : null;
};

export async function generateKariahSlipPdf(data) {
  const pdf = await createBrandedPdf("Slip Pendaftaran Ahli Kariah");

  const status = data.isapproved ? "Diluluskan" : "Menunggu Kelulusan";
  const maskedIc = data.icnumber ? maskIc(data.icnumber) : null;
  pdf.drawRefBox(
    data.id != null
      ? { label: "NO. PENDAFTARAN", value: String(data.id), statusLabel: "STATUS", status }
      : { label: "NO. KAD PENGENALAN", value: maskedIc, statusLabel: "STATUS", status },
  );

  pdf.drawSection("Maklumat Pendaftaran", [
    { label: "Nama Penuh", value: data.fullname },
    // the slip is always in Malay, whatever the app language
    { label: "Hubungan", value: data.relationship ? ms[FAMILY_RELATION_LABEL_KEYS[data.relationship]] : null },
    { label: "Ahli Utama", value: data.parentName },
    // with a registration no. in the ref box, the masked IC moves down here
    { label: "No. Kad Pengenalan", value: data.id != null ? maskedIc : null },
    { label: "Masjid", value: data.mosque?.name },
    { label: "Negeri", value: data.mosque?.state },
    { label: "Tarikh Pendaftaran", value: formatDate(data.createdat) },
    // only once approved; members approved before approvedat existed have none
    { label: "Tarikh Diluluskan", value: data.isapproved ? formatDate(data.approvedat) : null },
  ]);

  await pdf.finish({
    footerText:
      "Dokumen ini dijana secara automatik oleh sistem QubuR. Sila tunjukkan slip ini kepada pihak masjid jika diminta.",
    filename: `Slip-Kariah-${data.id ?? "pendaftaran"}.pdf`,
  });
}
