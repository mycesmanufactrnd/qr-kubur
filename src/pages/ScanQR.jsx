// @ts-nocheck
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { createPageUrl, resolveFileUrl } from "@/utils/index";
import {
  Camera,
  X,
  AlertCircle,
  CheckCircle,
  ScanLine,
  RefreshCw,
  MapPin,
  Building2,
  ChevronRight,
  ImageUp,
} from "lucide-react";
import QrScanner from "react-qr-scanner";
import {
  BinaryBitmap,
  DecodeHintType,
  GlobalHistogramBinarizer,
  HTMLCanvasElementLuminanceSource,
  HybridBinarizer,
  QRCodeReader,
} from "@zxing/library";
import { translate } from "@/utils/translations";
import BackNavigation from "@/components/BackNavigation";
import { useGetClientIp } from "@/utils/auth";
import { useGetGraveById } from "@/mutations/useGraveMutations";
import { useGetDeadPersonById } from "@/mutations/useDeadPersonMutations";
import { useGetGraveServiceByState } from "@/mutations/useOrganisationMutations";
import { useVisitLogMutations } from "@/mutations/useVisitLogMutations";
import PageLoadingComponent from "@/components/PageLoadingComponent";
import { showSuccess } from "@/components/ToastrNotification";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Link } from "react-router-dom";
import PageTour, { TourHelpButton } from "@/components/onboarding/PageTour";

const css = `
  @keyframes scanMove {
    0%   { top: 15%; opacity: 1; }
    48%  { top: 78%; opacity: 1; }
    50%  { top: 78%; opacity: 0; }
    51%  { top: 15%; opacity: 0; }
    53%  { top: 15%; opacity: 1; }
    100% { top: 15%; opacity: 1; }
  }
  .qr-scan-line {
    position: absolute;
    left: 12px; right: 12px; height: 2px;
    background: linear-gradient(90deg, transparent, #34d399, #10b981, #34d399, transparent);
    border-radius: 9999px;
    box-shadow: 0 0 8px 2px rgba(52,211,153,0.6);
    animation: scanMove 2.4s ease-in-out infinite;
  }
  @keyframes cornerPulse {
    0%, 100% { opacity: 1; }
    50%       { opacity: 0.5; }
  }
  .qr-corner { animation: cornerPulse 2.4s ease-in-out infinite; }
  @keyframes floatIcon {
    0%, 100% { transform: translateY(0px); }
    50%       { transform: translateY(-6px); }
  }
  .float-icon { animation: floatIcon 3s ease-in-out infinite; }
`;

// Reads a QR code from an image file entirely in the browser (temporary object URL + canvas);
// nothing is uploaded or stored. Returns the text, or null when no code is found. (zxing's own
// decodeFromImageUrl misses plain codes in 0.19, so the canvas is decoded directly.)
const MAX_DECODE_SIDE = 2000;
async function decodeQrFromFile(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, MAX_DECODE_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
    const hints = new Map([[DecodeHintType.TRY_HARDER, true]]);
    for (const Binarizer of [HybridBinarizer, GlobalHistogramBinarizer]) {
      try {
        const bitmap = new BinaryBitmap(
          new Binarizer(new HTMLCanvasElementLuminanceSource(canvas)),
        );
        return new QRCodeReader().decode(bitmap, hints).getText();
      } catch {
        // not found with this binarizer — try the next one
      }
    }
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function ScanQR() {
  const visitorIp = useGetClientIp();

  const [searchParams] = useSearchParams();
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [scannedGraveId, setScannedGraveId] = useState(null);
  const [scannedDeadPersonId, setScannedDeadPersonId] = useState(null);

  const { data: selectedGrave, isLoading: graveLoading } = useGetGraveById(
    scannedGraveId,
    { enabled: typeof scannedGraveId === "number" },
  );

  const { data: selectedDeadPerson, isLoading: personLoading } =
    useGetDeadPersonById(scannedDeadPersonId, {
      enabled: typeof scannedDeadPersonId === "number",
    });

  const result = selectedGrave
    ? { type: "grave", data: selectedGrave }
    : selectedDeadPerson
      ? { type: "deadperson", data: selectedDeadPerson }
      : null;

  const sourceGrave = scannedGraveId
    ? selectedGrave
    : scannedDeadPersonId
      ? selectedDeadPerson?.grave
      : null;

  const state = sourceGrave?.state ?? null;
  const graveOrganisationId = sourceGrave?.organisation?.id ?? null;

  const {
    data: graveServiceOrganisations = [],
    isLoading: isGraveServiceOrganisationsLoading,
  } = useGetGraveServiceByState(state, graveOrganisationId, {
    enabled: !!state && !!graveOrganisationId,
  });

  // Handle deep-link from native camera: /scanqr?type=grave&id=123
  useEffect(() => {
    const type = searchParams.get("type");
    const id = Number(searchParams.get("id"));
    if (!type || !id || isNaN(id)) return;
    if (type === "grave") setScannedGraveId(id);
    else if (type === "deadperson") setScannedDeadPersonId(id);
    // re-run when a new QR link opens the app while this page is already showing (useDeepLinks)
  }, [searchParams]);

  useEffect(() => {
    if (selectedGrave)
      showSuccess(`${translate("Record Found")}: ${selectedGrave.name}`);
    if (selectedDeadPerson)
      showSuccess(`${translate("Record Found")}: ${selectedDeadPerson.name}`);
  }, [selectedGrave, selectedDeadPerson]);

  const { createVisitLog: createVisitLogMutation } = useVisitLogMutations();

  const createVisitLog = async (type, id) => {
    if (!visitorIp) return;
    try {
      await createVisitLogMutation.mutateAsync({
        grave: type === "grave" ? { id } : null,
        deadperson: type === "deadperson" ? { id } : null,
        visitorip: visitorIp,
      });
    } catch (err) {
      console.error("Failed to log visit", err);
    }
  };

  const handleScan = async (data) => {
    if (data && !loading) {
      setLoading(true);
      setError("");
      setScanning(false);
      const qrCode = data.text || data;
      try {
        let type, id;
        if (/^https?:\/\//i.test(qrCode)) {
          const url = new URL(qrCode);
          type = url.searchParams.get("type");
          id = url.searchParams.get("id");
        } else {
          const parsed = JSON.parse(qrCode);
          type = parsed.type;
          id = parsed.id;
        }
        const numericId = Number(id);
        if (isNaN(numericId) || !type || !id) {
          setError(translate("Invalid QR code"));
          setLoading(false);
          return;
        }
        if (type === "grave") {
          setScannedGraveId(numericId);
          await createVisitLog(type, numericId);
        } else if (type === "deadperson") {
          setScannedDeadPersonId(numericId);
          await createVisitLog(type, numericId);
        } else {
          setError(translate("QR code not found in system."));
        }
      } catch {
        setError(translate("Invalid QR code"));
      } finally {
        setLoading(false);
      }
    }
  };

  // Wide screens: scan a picked image instead of the camera (decodeQrFromFile — never uploaded or
  // stored); the input is cleared straight away so the page keeps no reference to the file.
  const fileInputRef = useRef(null);
  const handleImageFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || loading) return;
    setError("");
    let text = null;
    try {
      text = await decodeQrFromFile(file);
    } catch {
      // not a readable image
    }
    if (text) await handleScan(text);
    else setError(translate("No QR code found in this image"));
  };

  const handleError = () => {
    setError(translate("Camera error. Please check camera permissions."));
  };

  const navigateToResult = () => {
    if (result?.type === "grave") {
      window.location.href =
        createPageUrl("GraveDetails") + `?id=${result.data.id}`;
    } else if (result?.type === "deadperson") {
      window.location.href =
        createPageUrl("DeadPersonDetails") + `?id=${result.data.id}`;
    }
  };

  const handleReset = () => {
    setError("");
    setScannedGraveId(null);
    setScannedDeadPersonId(null);
  };

  if (graveLoading || personLoading) {
    return (
      <div className="min-h-screen">
        <BackNavigation title={translate("Scan QR")} />
        <PageLoadingComponent />
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <style>{css}</style>
      <BackNavigation title={translate("Scan QR Code")} rightAction={<TourHelpButton id="ScanQR" />} />
      <PageTour id="ScanQR" />

      {/* lg+: scanner (or result) on the left, how-to (or grave services) on the right */}
      <div className="max-w-2xl mx-auto px-4 pt-4 space-y-4 lg:max-w-5xl lg:px-0 lg:pt-2 lg:space-y-0 lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-6 lg:items-start">
        {!result && (
          <div className="rounded-3xl overflow-hidden shadow-lg lg:col-start-1 lg:row-start-1">
            {scanning ? (
              <div className="relative aspect-square w-full bg-black">
                <QrScanner
                  delay={300}
                  onError={handleError}
                  onScan={handleScan}
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  constraints={{ video: { facingMode: "environment" } }}
                />

                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="relative w-60 h-60">
                    <div className="absolute -inset-[9999px] bg-black/50" />
                    <div className="absolute inset-0 border border-white/10 rounded-2xl" />
                    <span className="qr-corner absolute top-0 left-0 w-10 h-10 border-t-[3px] border-l-[3px] border-emerald-400 rounded-tl-xl" />
                    <span className="qr-corner absolute top-0 right-0 w-10 h-10 border-t-[3px] border-r-[3px] border-emerald-400 rounded-tr-xl" />
                    <span className="qr-corner absolute bottom-0 left-0 w-10 h-10 border-b-[3px] border-l-[3px] border-emerald-400 rounded-bl-xl" />
                    <span className="qr-corner absolute bottom-0 right-0 w-10 h-10 border-b-[3px] border-r-[3px] border-emerald-400 rounded-br-xl" />
                    <div className="qr-scan-line" />
                  </div>
                </div>

                <div className="absolute bottom-5 left-0 right-0 flex justify-center">
                  <div className="px-5 py-2 bg-black/50 backdrop-blur-md rounded-full border border-white/20">
                    <p className="text-white text-xs font-medium tracking-wide">
                      {translate("Point camera to QR code")}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setScanning(false)}
                  className="absolute top-4 right-4 w-9 h-9 flex items-center justify-center bg-black/50 backdrop-blur-md border border-white/20 rounded-full text-white active:opacity-70"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div
                style={{
                  background:
                    "linear-gradient(160deg, #063d2e 0%, #0a5c42 40%, #0d7a58 70%, #10956a 100%)",
                }}
                className="px-6 pt-10 pb-8 flex flex-col items-center text-center relative overflow-hidden"
              >
                <div
                  className="absolute inset-0 pointer-events-none opacity-40"
                  style={{
                    backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='%23ffffff' fill-opacity='0.05'%3E%3Ccircle cx='30' cy='30' r='2'/%3E%3C/g%3E%3C/svg%3E")`,
                  }}
                />

                <div className="relative w-44 h-44 mb-6 float-icon">
                  <div className="absolute inset-0 rounded-2xl bg-emerald-400/10 scale-110" />
                  <span className="qr-corner absolute top-0 left-0 w-12 h-12 border-t-[4px] border-l-[4px] border-white/80 rounded-tl-2xl" />
                  <span className="qr-corner absolute top-0 right-0 w-12 h-12 border-t-[4px] border-r-[4px] border-white/80 rounded-tr-2xl" />
                  <span className="qr-corner absolute bottom-0 left-0 w-12 h-12 border-b-[4px] border-l-[4px] border-white/80 rounded-bl-2xl" />
                  <span className="qr-corner absolute bottom-0 right-0 w-12 h-12 border-b-[4px] border-r-[4px] border-white/80 rounded-br-2xl" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-16 h-16 rounded-2xl bg-white/15 backdrop-blur flex items-center justify-center border border-white/20">
                      <ScanLine className="w-8 h-8 text-white" />
                    </div>
                  </div>
                  <div className="qr-scan-line" />
                </div>

                <h2 className="text-xl font-bold text-white mb-1 tracking-tight">
                  {translate("Scan QR Code")}
                </h2>
                <p className="text-sm text-white/60 mb-8 max-w-[240px] leading-relaxed">
                  {translate(
                    "Scan QR code on tombstone or record to view information.",
                  )}
                </p>

                <div className="contents lg:flex lg:items-start lg:justify-center lg:gap-3">
                  <button
                    data-tour="scan-open"
                    onClick={() => setScanning(true)}
                    disabled={loading}
                    className="flex items-center gap-2.5 px-8 py-3.5 rounded-2xl bg-white text-emerald-700 text-sm font-bold shadow-lg shadow-black/20 active:opacity-80 transition-all disabled:opacity-50 mb-4 lg:px-6 lg:hover:bg-emerald-50"
                  >
                    <Camera className="w-4 h-4" />
                    {translate("Open Camera")}
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={loading}
                    className="hidden lg:flex items-center gap-2.5 px-6 py-3.5 rounded-2xl border border-white/40 bg-white/10 text-white text-sm font-bold hover:bg-white/20 transition-colors disabled:opacity-50"
                  >
                    <ImageUp className="w-4 h-4" />
                    {translate("Upload QR Image")}
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleImageFile}
                  />
                </div>
                <p className="hidden lg:block relative text-xs text-white/60 max-w-xs leading-relaxed">
                  {translate("The image is read on this device only and is not uploaded or saved.")}
                </p>
              </div>
            )}
          </div>
        )}

        {error && (
          <div className="flex items-center gap-3 px-4 py-3.5 bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-800 rounded-2xl lg:col-start-1">
            <div className="w-8 h-8 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center shrink-0">
              <AlertCircle className="w-4 h-4 text-red-500 dark:text-red-400" />
            </div>
            <p className="text-sm font-medium text-red-600 dark:text-red-400 flex-1">{error}</p>
            <button
              onClick={() => {
                setError("");
                setScanning(true);
              }}
              className="text-xs text-red-400 dark:text-red-500 font-semibold underline underline-offset-2 shrink-0 active:opacity-70"
            >
              {translate("Try again")}
            </button>
          </div>
        )}

        {result && (
          <>
            <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 overflow-hidden lg:col-start-1 lg:row-start-1">
              <div className="bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-3 flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-white" />
                <p className="text-xs font-semibold text-white uppercase tracking-widest">
                  {translate("Record Found")}
                </p>
              </div>

              <div className="p-4 space-y-3">
                <div>
                  <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 leading-tight">
                    {result.data.name}
                  </h3>

                  {result.type === "grave" && result.data.state && (
                    <p className="flex items-center gap-1 text-sm text-slate-500 dark:text-slate-400 mt-1">
                      <MapPin className="w-3.5 h-3.5" />
                      {result.data.state}
                    </p>
                  )}
                  {result.type === "grave" && result.data.block && (
                    <p className="text-sm text-slate-400 dark:text-slate-500 mt-0.5">
                      {translate("Block")} {result.data.block},{" "}
                      {translate("Lot")} {result.data.lot}
                    </p>
                  )}
                  {result.type === "deadperson" && result.data.dateofdeath && (
                    <p className="text-sm text-slate-400 dark:text-slate-500 mt-0.5">
                      {new Date(result.data.dateofdeath).toLocaleDateString(
                        "ms-MY",
                      )}
                    </p>
                  )}
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    onClick={navigateToResult}
                    className="flex-1 h-11 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 text-white text-sm font-semibold shadow-sm shadow-emerald-200 active:opacity-80 transition-all"
                  >
                    {translate("View Details")}
                  </button>
                  <button
                    onClick={handleReset}
                    className="flex items-center gap-1.5 px-4 h-11 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-sm font-semibold active:opacity-70 transition-opacity"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    {translate("Scan Again")}
                  </button>
                </div>
              </div>
            </div>
            <Card className="border-0 shadow-sm dark:bg-gray-800 lg:col-start-2 lg:row-start-1">
              <CardContent className="p-3 space-y-3">
                <h2 className="text-sm font-semibold text-gray-900 dark:text-white">
                  {translate("Grave Services")}
                </h2>

                {isGraveServiceOrganisationsLoading ? (
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {translate("Loading...")}
                  </p>
                ) : graveServiceOrganisations.length === 0 ? (
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {translate(
                      "No grave service organisations available in this state",
                    )}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {graveServiceOrganisations.map((organisation) => (
                      <Link
                        key={organisation.id}
                        to={`${createPageUrl("OrganisationDetails")}?id=${organisation.id}${
                          selectedDeadPerson
                            ? `&deadpersonId=${selectedDeadPerson.id}`
                            : selectedGrave
                              ? `&graveId=${selectedGrave.id}`
                              : ""
                        }`}
                        className="block"
                      >
                        <Card className="border border-gray-100 dark:border-gray-700 shadow-none hover:border-violet-300 dark:hover:border-violet-500 transition-colors">
                          <CardContent className="p-3">
                            <div className="flex items-start gap-3">
                              <div className="w-10 h-10 rounded-lg overflow-hidden bg-violet-100 dark:bg-violet-900 flex items-center justify-center shrink-0">
                                {organisation.photourl ? (
                                  <img
                                    src={resolveFileUrl(
                                      organisation.photourl,
                                      "bucket-organisation",
                                    )}
                                    referrerPolicy="no-referrer"
                                    onError={(e) => { e.currentTarget.style.display = "none"; }}
                                    alt={organisation.name}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <Building2 className="w-5 h-5 text-violet-600 dark:text-violet-300" />
                                )}
                              </div>
                              <div className="flex-1 min-w-0 space-y-2">
                                <div className="flex items-center justify-between gap-2">
                                  <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                                    {organisation.name}
                                  </p>
                                  <ChevronRight className="w-4 h-4 text-gray-400 shrink-0" />
                                </div>
                                <div className="flex flex-wrap gap-1">
                                  {(organisation.serviceoffered || [])
                                    .slice(0, 2)
                                    .map((serviceName) => (
                                      <Badge
                                        key={`${organisation.id}-${serviceName}`}
                                        variant="secondary"
                                        className="text-[10px]"
                                      >
                                        {serviceName}
                                      </Badge>
                                    ))}

                                  {(organisation.serviceoffered || []).length >
                                    2 && (
                                    <Badge
                                      variant="secondary"
                                      className="text-[10px]"
                                    >
                                      +
                                      {(organisation.serviceoffered || [])
                                        .length - 2}
                                    </Badge>
                                  )}
                                </div>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      </Link>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}

        {!result && !scanning && (
          <div data-tour="scan-howto" className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 overflow-hidden lg:col-start-2 lg:row-start-1">
            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-700">
              <p className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
                {translate("How to use")}
              </p>
            </div>
            <div className="divide-y divide-slate-50 dark:divide-slate-700">
              {[
                {
                  step: "01",
                  icon: Camera,
                  color: "bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400",
                  text: translate("Open scanner in this app or camera"),
                },
                {
                  step: "02",
                  icon: ScanLine,
                  color: "bg-blue-50 dark:bg-blue-900/30 text-blue-500 dark:text-blue-400",
                  text: translate("Aim at the QR code on the grave marker or cemetery"),
                },
                {
                  step: "03",
                  icon: CheckCircle,
                  color: "bg-violet-50 dark:bg-violet-900/30 text-violet-500 dark:text-violet-400",
                  text: translate("Cemetery and Dead Person details will appear automatically"),
                },
              ].map(({ step, icon: Icon, color, text }) => (
                <div key={step} className="flex items-center gap-3 px-4 py-3.5">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${color}`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-snug flex-1">
                    {text}
                  </p>
                  <span className="text-xs font-bold text-slate-200 dark:text-slate-700">
                    {step}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
