// @ts-nocheck
// Receipt for a successful Billplz (FPX online banking) payment. Data comes
// from billplz.getReceipt, which never returns payer personal data — keep it
// that way here too (no name, IC, phone or email on the receipt).
import { createBrandedPdf } from "./ReceiptTemplate";

const PURPOSE_LABELS = {
  donation: "Derma",
  tahlil: "Tahlil",
  deathcharity: "Khairat Kematian",
  quotation: "Sebut Harga",
};

const formatPaidAt = (iso) => {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString("ms-MY", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kuala_Lumpur",
  });
};

export async function generatePaymentReceiptPdf(data) {
  const purpose = PURPOSE_LABELS[data.purpose] ?? "Bayaran";
  const pdf = await createBrandedPdf("RESIT PEMBAYARAN");

  pdf.drawRefBox({
    label: "NO. RESIT",
    value: data.orderNo,
    statusLabel: "STATUS",
    status: "BERJAYA",
  });

  pdf.drawSection("Maklumat Pembayaran", [
    { label: "Tarikh Bayaran", value: formatPaidAt(data.paidAt) },
    { label: "Kaedah Bayaran", value: "FPX Online Banking (Billplz)" },
    { label: "ID Bil Billplz", value: data.billId },
    { label: "ID Transaksi", value: data.transactionId },
  ]);

  pdf.drawSection("Maklumat Penerima", [
    { label: "Penerima", value: data.recipientName },
    { label: "Tujuan", value: purpose },
  ]);

  pdf.drawItemTable("Butiran Bayaran", [
    { label: purpose, amountSen: data.amountSen },
    { label: "Yuran Penyelenggaraan", amountSen: data.maintenanceFeeSen },
  ]);

  await pdf.finish({
    footerText: "Resit ini dijana oleh komputer, tiada tandatangan diperlukan.",
    filename: `Resit-${data.orderNo || "pembayaran"}.pdf`,
  });
}
