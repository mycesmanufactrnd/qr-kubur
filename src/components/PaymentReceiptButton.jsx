// @ts-nocheck
// "Download Receipt" for a Billplz (FPX) payment. Renders nothing when the
// order has no successful online payment, so it is safe to drop onto any
// result card. QR payments are never recorded, so they never get one.
// `showUnavailable` (success screen): also show the loading / not-ready text
// instead of rendering nothing.
import { useState } from "react";
import { Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { showError } from "@/components/ToastrNotification";
import { translate } from "@/utils/translations";
import { useGetBillplzReceipt } from "@/mutations/useBillplzMutations";
import { generatePaymentReceiptPdf } from "@/components/PDF/PaymentReceipt";

export default function PaymentReceiptButton({ orderNo, showUnavailable = false }) {
  const [isGenerating, setIsGenerating] = useState(false);
  const { data: receipt, isLoading, error, refetch } = useGetBillplzReceipt(orderNo);

  if (!orderNo) return null;

  if (isLoading) {
    if (!showUnavailable) return null;
    return (
      <Button disabled variant="outline" className="w-full h-11 rounded-xl">
        <Loader2 className="w-4 h-4 mr-2 animate-spin" aria-hidden="true" />
        {translate("Preparing receipt...")}
      </Button>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm text-slate-500 dark:text-slate-400">
        <span>{translate("Could not check for a receipt.")}</span>
        <Button variant="outline" size="sm" className="rounded-lg" onClick={() => refetch()}>
          {translate("Retry")}
        </Button>
      </div>
    );
  }

  if (!receipt) {
    if (!showUnavailable) return null;
    return (
      <p className="text-sm text-slate-500 dark:text-slate-400">
        {translate("Receipt is not available yet. You can download it later from the status page.")}
      </p>
    );
  }

  const handleDownload = async () => {
    setIsGenerating(true);
    try {
      await generatePaymentReceiptPdf(receipt);
    } catch {
      showError(translate("Could not create the receipt. Please try again."));
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <Button
      type="button"
      onClick={handleDownload}
      disabled={isGenerating}
      className="w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white"
    >
      {isGenerating ? (
        <Loader2 className="w-4 h-4 mr-2 animate-spin" aria-hidden="true" />
      ) : (
        <Download className="w-4 h-4 mr-2" aria-hidden="true" />
      )}
      {translate("Download Receipt")}
    </Button>
  );
}
