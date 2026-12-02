// @ts-nocheck
import { createBrandedPdf, TEXT_DARK } from "./ReceiptTemplate";

export async function generateJenazahCasePdf(data) {
  const pdf = await createBrandedPdf("Permohonan Pengurusan Jenazah");
  const { doc, marginX, contentWidth } = pdf;

  pdf.drawRefBox({
    label: "NO. RUJUKAN",
    value: data.referenceno,
    statusLabel: "STATUS",
    status: "Menunggu Kelulusan",
  });

  pdf.drawSection("Maklumat Jenazah", [
    { label: "Nama Penuh", value: data.fullname },
    { label: "No. Kad Pengenalan", value: data.icnumber },
    { label: "No. Telefon", value: data.phone },
    { label: "Tarikh Pengebumian", value: data.burialdate },
    {
      label: "Masa Pengebumian",
      value: [data.burialtime, data.burialtimenote].filter(Boolean).join(" — ") || null,
    },
  ]);

  pdf.drawSection("Maklumat Masjid", [
    { label: "Nama Masjid", value: data.mosqueName },
    { label: "Alamat", value: data.mosqueAddress },
  ]);

  pdf.drawSection("Maklumat Waris", [
    { label: "Nama Waris", value: data.heirname },
    { label: "No. Tel. Waris", value: data.heirphoneno },
  ]);

  pdf.drawItemTable(
    "Bayaran Pengurusan Jenazah",
    data.jenazahPayment?.map((p) => ({
      label: p.item,
      amountSen: Math.round((Number(p.price) || 0) * 100),
    })),
  );

  if (data.graveRules?.length > 0) {
    pdf.drawSectionHeader("Syarat Penempatan Tanah Perkuburan");

    const ruleLineHeight = 5;
    data.graveRules.forEach((rule, i) => {
      const lines = doc.splitTextToSize(`${i + 1}. ${rule}`, contentWidth - 6);
      const rowHeight = Math.max(7, lines.length * ruleLineHeight + 3);

      pdf.ensureSpace(rowHeight);
      pdf.drawRowBox(i, rowHeight);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(...TEXT_DARK);
      doc.text(lines, marginX + 3, pdf.y + ruleLineHeight - 0.5);

      pdf.y += rowHeight;
    });
    pdf.y += 8;
  }

  const reminderText =
    "PENTING: Sila bawa hardcopy Surat Pengesahan Kematian dan Laporan Polis, serta sebarang dokumen sokongan berkaitan, semasa ke masjid.";
  const reminderLines = doc.splitTextToSize(reminderText, contentWidth - 8);
  const reminderHeight = reminderLines.length * 5 + 8;
  pdf.ensureSpace(reminderHeight);
  doc.setDrawColor(217, 119, 6);
  doc.setFillColor(255, 251, 235);
  doc.roundedRect(marginX, pdf.y, contentWidth, reminderHeight, 2, 2, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(146, 64, 14);
  doc.text(reminderLines, marginX + 4, pdf.y + 6);
  pdf.y += reminderHeight + 8;

  await pdf.finish({
    footerText:
      "Dokumen ini dijana secara automatik oleh sistem QubuR. Sila simpan no. rujukan ini untuk semakan status permohonan.",
    filename: `Jenazah-${data.referenceno || "permohonan"}.pdf`,
  });
}
