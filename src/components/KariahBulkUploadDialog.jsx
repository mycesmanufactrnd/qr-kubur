// @ts-nocheck
// Bulk CSV/Excel import of kariah members into one mosque, shared by the
// desktop and mobile "Kariah Registrations" admin pages. Imported rows become
// approved main members; the server re-checks the mosque is in the admin's
// scope and reports skipped rows in `errors`.
import { useEffect, useState } from "react";
import { Download, FileText, Save, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { showError, showSuccess } from "@/components/ToastrNotification";
import { translate } from "@/utils/translations";
import {
  useGetKariahImportMosques,
  useImportKariahMembers,
} from "@/mutations/useDeathCharityMemberMutations";

const KARIAH_TEMPLATE_HEADERS = [
  "fullname",
  "icnumber",
  "phone",
  "email",
  "address",
];
const ACCEPTED_FILE = /\.(csv|xlsx|xls)$/i;

function downloadKariahTemplate() {
  const csv = KARIAH_TEMPLATE_HEADERS.join(",") + "\n";
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "kariah_members_template.csv";
  link.click();
  URL.revokeObjectURL(url);
}

export default function KariahBulkUploadDialog({ open, onOpenChange }) {
  const [mosqueId, setMosqueId] = useState("");
  const [uploadFile, setUploadFile] = useState(null);
  const [dragOver, setDragOver] = useState(false);
  // a partial import stays open so the admin can read every skipped row
  const [result, setResult] = useState(null);

  const {
    mosques,
    isLoading: mosquesLoading,
    isError: mosquesError,
  } = useGetKariahImportMosques({ enabled: open });
  const importKariahMembers = useImportKariahMembers();

  // one mosque in scope: nothing to choose
  useEffect(() => {
    if (open && !mosqueId && mosques.length === 1) {
      setMosqueId(String(mosques[0].id));
    }
  }, [open, mosqueId, mosques]);

  const close = () => {
    setUploadFile(null);
    setResult(null);
    setMosqueId("");
    onOpenChange(false);
  };

  const pickFile = (file) => {
    if (!file) return;
    if (!ACCEPTED_FILE.test(file.name)) {
      showError(translate("Only CSV and Excel files are accepted"));
      return;
    }
    setResult(null);
    setUploadFile(file);
  };

  const handleImport = () => {
    if (!uploadFile || !mosqueId) return;
    importKariahMembers.mutate(
      { file: uploadFile, mosqueId: Number(mosqueId) },
      {
        onSuccess: ({ count, errors }) => {
          setUploadFile(null);
          if (errors?.length > 0) {
            setResult({ count, errors });
            return;
          }
          showSuccess(
            `${count} ${translate("kariah members imported successfully")}`,
          );
          close();
        },
        onError: (err) =>
          showError(translate(err?.message || "Import failed")),
      },
    );
  };

  const isImporting = importKariahMembers.isPending;
  const mosquePlaceholder = mosquesLoading
    ? translate("Loading...")
    : mosquesError || mosques.length === 0
      ? translate("No mosques found.")
      : translate("Select Mosque");

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {translate("Upload Kariah Members via CSV / Excel")}
          </DialogTitle>
          <DialogDescription>
            {translate(
              "Download the template, fill in the data, then upload the file.",
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label htmlFor="kariah-import-mosque">{translate("Mosque")}</Label>
            <Select
              value={mosqueId}
              onValueChange={setMosqueId}
              disabled={mosquesLoading || mosques.length === 0 || isImporting}
            >
              <SelectTrigger id="kariah-import-mosque">
                <SelectValue placeholder={mosquePlaceholder} />
              </SelectTrigger>
              <SelectContent>
                {mosques.map((m) => (
                  <SelectItem key={m.id} value={String(m.id)}>
                    {m.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              {translate(
                "Imported members are approved immediately as main members of the selected mosque.",
              )}
            </p>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-lg border border-dashed border-stone-300 bg-stone-50 px-4 py-3 dark:border-stone-700 dark:bg-stone-800/50">
            <div className="flex items-center gap-2 text-sm text-stone-600 dark:text-stone-400">
              <FileText className="w-4 h-4 text-stone-400" />
              <span className="font-medium">{translate("CSV Template")}</span>
              <span className="text-xs text-stone-500 dark:text-stone-400">
                ({KARIAH_TEMPLATE_HEADERS.length} {translate("columns")})
              </span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={downloadKariahTemplate}
              className="gap-1.5 text-xs"
            >
              <Download className="w-3.5 h-3.5" />
              {translate("Download")}
            </Button>
          </div>

          <label
            htmlFor="kariah-csv-upload"
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              pickFile(e.dataTransfer?.files?.[0]);
            }}
            className={`flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed cursor-pointer transition-colors p-8 focus-within:ring-2 focus-within:ring-amber-500 focus-within:ring-offset-2 ${
              dragOver
                ? "border-amber-400 bg-amber-50 dark:border-amber-500 dark:bg-amber-900/20"
                : uploadFile
                  ? "border-emerald-400 bg-emerald-50 dark:border-emerald-500 dark:bg-emerald-900/20"
                  : "border-stone-200 bg-stone-50 hover:border-stone-300 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800/50 dark:hover:border-stone-600 dark:hover:bg-stone-800"
            }`}
          >
            {/* sr-only, not hidden: the file input must stay keyboard-reachable */}
            <input
              id="kariah-csv-upload"
              type="file"
              accept=".csv,.xlsx,.xls"
              className="sr-only"
              disabled={isImporting}
              onChange={(e) => {
                pickFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            {uploadFile ? (
              <>
                <FileText className="w-8 h-8 text-emerald-500" />
                <p className="text-sm font-medium text-emerald-700 dark:text-emerald-300 break-all text-center">
                  {uploadFile.name}
                </p>
                <p className="text-xs text-emerald-600 dark:text-emerald-400">
                  {(uploadFile.size / 1024).toFixed(1)} KB
                </p>
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    setUploadFile(null);
                  }}
                  className="text-xs text-stone-500 hover:text-stone-700 underline mt-1 dark:text-stone-400 dark:hover:text-stone-200"
                >
                  {translate("Remove")}
                </button>
              </>
            ) : (
              <>
                <Upload className="w-8 h-8 text-stone-300" />
                <p className="text-sm font-medium text-stone-500 dark:text-stone-400 text-center">
                  {translate("Click or drag & drop your file here")}
                </p>
                <p className="text-xs text-stone-500 dark:text-stone-400">
                  .csv, .xlsx, .xls {translate("files only")}
                </p>
              </>
            )}
          </label>

          {result && (
            <div
              role="status"
              className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-900/20 dark:text-amber-200"
            >
              <p className="font-medium">
                {result.count} {translate("records imported")},{" "}
                {result.errors.length} {translate("rows skipped")}
              </p>
              <ul className="mt-2 max-h-40 overflow-y-auto list-disc pl-5 text-xs space-y-0.5">
                {result.errors.map((error, i) => (
                  <li key={i}>{error}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button type="button" variant="destructive" onClick={close}>
            {translate("Cancel")}
          </Button>
          <Button
            type="button"
            className="bg-amber-600 hover:bg-amber-700 text-white"
            disabled={!uploadFile || !mosqueId || isImporting}
            onClick={handleImport}
          >
            <Save className="w-4 h-4 mr-2" />
            {isImporting ? translate("Importing...") : translate("Import")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
