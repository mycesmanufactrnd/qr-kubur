// @ts-nocheck
// Shared jsPDF building blocks for QubuR documents (Jenazah application,
// payment receipt, Kariah slip): green branded header, centred title,
// reference box, label/value sections, item table with total, footer with
// page numbers, and save/share. Each document file only lays out its content.
import { jsPDF } from "jspdf";
import { Capacitor } from "@capacitor/core";
import { Filesystem, Directory } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";

const APP_NAME = "QubuR";
const APP_TAGLINE = "Grave Management & Islamic Services Platform";
const LOGO_URL = "/Logo.jpg";

export const PRIMARY = [21, 128, 61]; // emerald-700
export const PRIMARY_DARK = [6, 78, 59]; // emerald-900
export const TEXT_DARK = [15, 23, 42]; // slate-900
export const TEXT_MUTED = [100, 116, 139]; // slate-500
export const BORDER = [226, 232, 240]; // slate-200
export const ROW_ALT_BG = [248, 250, 252]; // slate-50
const PRIMARY_LIGHT_BG = [240, 253, 244]; // emerald-50

// Amounts are integer sen so totals never pick up float error.
export const formatSen = (sen) => `RM ${(Number(sen || 0) / 100).toFixed(2)}`;

const loadImageAsDataUrl = (url) =>
  new Promise((resolve, reject) => {
    fetch(url)
      .then((res) => res.blob())
      .then((blob) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      })
      .catch(reject);
  });

// Draws the branded header and the document title, and returns the drawing
// helpers. `pdf.y` is the running cursor; helpers advance it.
export async function createBrandedPdf(title) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 15;
  const contentWidth = pageWidth - marginX * 2;
  const headerHeight = 34;

  doc.setFillColor(...PRIMARY);
  doc.rect(0, 0, pageWidth, headerHeight, "F");

  try {
    const logoDataUrl = await loadImageAsDataUrl(LOGO_URL);
    doc.addImage(logoDataUrl, "JPEG", marginX, 6, 22, 22);
  } catch {
    // continue without the logo if it can't be loaded
  }

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text(APP_NAME, marginX + 28, 17);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text(APP_TAGLINE, marginX + 28, 23);

  doc.setFontSize(8);
  doc.text(
    `Dijana: ${new Date().toLocaleString("ms-MY", { dateStyle: "medium", timeStyle: "short" })}`,
    pageWidth - marginX,
    28,
    { align: "right" },
  );

  const pdf = {
    doc,
    pageWidth,
    pageHeight,
    marginX,
    contentWidth,
    y: headerHeight + 12,
  };

  doc.setTextColor(...TEXT_DARK);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text(title, pageWidth / 2, pdf.y, { align: "center" });
  pdf.y += 10;

  pdf.ensureSpace = (needed) => {
    if (pdf.y + needed > pageHeight - 20) {
      doc.addPage();
      pdf.y = 15;
    }
  };

  pdf.drawRefBox = ({ label, value, statusLabel, status }) => {
    const refBoxHeight = 20;
    const y = pdf.y;
    doc.setDrawColor(...PRIMARY);
    doc.setFillColor(...PRIMARY_LIGHT_BG);
    doc.roundedRect(marginX, y, contentWidth, refBoxHeight, 2, 2, "FD");

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...TEXT_MUTED);
    doc.text(label, marginX + 6, y + 8);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(15);
    doc.setTextColor(...PRIMARY_DARK);
    doc.text(value || "-", marginX + 6, y + 16);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...TEXT_MUTED);
    doc.text(statusLabel, pageWidth - marginX - 6, y + 8, { align: "right" });
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(...PRIMARY_DARK);
    doc.text(status, pageWidth - marginX - 6, y + 16, { align: "right" });

    pdf.y += refBoxHeight + 10;
  };

  pdf.drawSectionHeader = (sectionTitle) => {
    pdf.ensureSpace(14);
    doc.setFillColor(...PRIMARY);
    doc.rect(marginX, pdf.y, contentWidth, 8, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.text(sectionTitle.toUpperCase(), marginX + 3, pdf.y + 5.5);
    pdf.y += 8;
  };

  // Row background + border; rows alternate white / slate-50.
  pdf.drawRowBox = (i, rowHeight) => {
    const bg = i % 2 === 0 ? [255, 255, 255] : ROW_ALT_BG;
    doc.setFillColor(...bg);
    doc.rect(marginX, pdf.y, contentWidth, rowHeight, "F");
    doc.setDrawColor(...BORDER);
    doc.rect(marginX, pdf.y, contentWidth, rowHeight);
  };

  // Label/value rows; rows with an empty value are skipped, and the whole
  // section is skipped when none are left.
  pdf.drawSection = (sectionTitle, rows) => {
    const visibleRows = rows.filter((r) => r.value != null && r.value !== "");
    if (!visibleRows.length) return;

    pdf.drawSectionHeader(sectionTitle);

    const labelWidth = 50;
    const valueX = marginX + labelWidth + 4;
    const valueMaxWidth = contentWidth - labelWidth - 8;
    const lineHeight = 5;

    visibleRows.forEach((row, i) => {
      const lines = doc.splitTextToSize(String(row.value), valueMaxWidth);
      const rowHeight = Math.max(9, lines.length * lineHeight + 4);

      pdf.ensureSpace(rowHeight);
      pdf.drawRowBox(i, rowHeight);

      const textY =
        pdf.y + (rowHeight - lines.length * lineHeight) / 2 + lineHeight - 1.3;

      doc.setFont("helvetica", "bold");
      doc.setFontSize(9);
      doc.setTextColor(...TEXT_MUTED);
      doc.text(row.label, marginX + 3, textY);

      doc.setFont("helvetica", "normal");
      doc.setTextColor(...TEXT_DARK);
      doc.text(lines, valueX, textY);

      pdf.y += rowHeight;
    });

    pdf.y += 8;
  };

  // items: [{ label, amountSen }]. The JUMLAH row is the sum of amountSen.
  pdf.drawItemTable = (sectionTitle, items) => {
    if (!items?.length) return;

    pdf.drawSectionHeader(sectionTitle);

    const priceColWidth = 35;
    const itemColWidth = contentWidth - priceColWidth;
    const priceX = marginX + itemColWidth + priceColWidth - 3;
    const rowHeight = 8;

    let totalSen = 0;
    items.forEach((item, i) => {
      const amountSen = Number(item.amountSen) || 0;
      totalSen += amountSen;

      pdf.ensureSpace(rowHeight);
      pdf.drawRowBox(i, rowHeight);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(...TEXT_DARK);
      doc.text(String(item.label ?? "-"), marginX + 3, pdf.y + 5.5, {
        maxWidth: itemColWidth - 6,
      });
      doc.text(formatSen(amountSen), priceX, pdf.y + 5.5, { align: "right" });

      pdf.y += rowHeight;
    });

    pdf.ensureSpace(rowHeight);
    doc.setFillColor(...PRIMARY_LIGHT_BG);
    doc.rect(marginX, pdf.y, contentWidth, rowHeight, "F");
    doc.setDrawColor(...PRIMARY);
    doc.rect(marginX, pdf.y, contentWidth, rowHeight);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(...PRIMARY_DARK);
    doc.text("JUMLAH", marginX + 3, pdf.y + 5.5);
    doc.text(formatSen(totalSen), priceX, pdf.y + 5.5, { align: "right" });
    pdf.y += rowHeight + 8;
  };

  // Footer on every page, then save (web) or share (native).
  pdf.finish = async ({ footerText, filename }) => {
    const pageCount = doc.internal.getNumberOfPages();
    for (let p = 1; p <= pageCount; p++) {
      doc.setPage(p);
      doc.setDrawColor(...BORDER);
      doc.line(marginX, pageHeight - 16, pageWidth - marginX, pageHeight - 16);
      doc.setFont("helvetica", "italic");
      doc.setFontSize(7.5);
      doc.setTextColor(...TEXT_MUTED);
      doc.text(footerText, pageWidth / 2, pageHeight - 11, {
        align: "center",
        maxWidth: contentWidth,
      });
      doc.text(`${p} / ${pageCount}`, pageWidth - marginX, pageHeight - 6, {
        align: "right",
      });
    }

    await savePdf(doc, filename);
  };

  return pdf;
}

async function savePdf(doc, filename) {
  // doc.save() relies on the browser's <a download> mechanism, which Android
  // WebView doesn't implement — clicking it silently does nothing. On native,
  // write the PDF to the app's cache dir instead and hand it to the native
  // share sheet, which lets the user save it or send it on from there.
  if (Capacitor.isNativePlatform()) {
    const base64Data = doc.output("datauristring").split(",")[1];
    const { uri } = await Filesystem.writeFile({
      path: filename,
      data: base64Data,
      directory: Directory.Cache,
    });
    await Share.share({ title: filename, url: uri });
  } else {
    doc.save(filename);
  }
}
