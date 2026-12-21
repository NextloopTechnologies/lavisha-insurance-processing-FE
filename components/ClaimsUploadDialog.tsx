"use client";

import { useRef, useState } from "react";
import { Download, FileSpreadsheet } from "lucide-react";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { apiMessage } from "@/lib/apiError";
import { STATUS_NAMES } from "@/lib/claimStatus";
import { ImportCheck, ImportRow, checkClaimsFile, downloadSample, importClaimsFile } from "@/services/claimImport";

const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-IN")} ${n === 1 ? one : many}`;

/** Adds new claims from an Excel file: check first, then save. Nothing is saved while any row has an error. */
export default function ClaimsUploadDialog({ onClose, onAdded }: { onClose: () => void; onAdded: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [check, setCheck] = useState<ImportCheck | null>(null);
  const [problem, setProblem] = useState("");
  const [include, setInclude] = useState<number[]>([]);
  const [busy, setBusy] = useState<"" | "sample" | "check" | "save">("");
  const input = useRef<HTMLInputElement>(null);

  const choose = async (chosen?: File) => {
    if (!chosen) return;
    setFile(chosen);
    setCheck(null);
    setInclude([]);
    setProblem("");
    if (chosen.size > 5 * 1024 * 1024) return setProblem("The file is larger than 5 MB. Split it into smaller files.");
    setBusy("check");
    try {
      setCheck((await checkClaimsFile(chosen)).data);
    } catch (error) {
      setProblem(apiMessage(error, "Could not read the file. Please try again."));
    } finally {
      setBusy("");
    }
  };

  const sample = async () => {
    setBusy("sample");
    try {
      await downloadSample();
    } catch (error) {
      toast.error("Could not download the sample file. Please try again.");
    } finally {
      setBusy("");
    }
  };

  const save = async () => {
    setBusy("save");
    try {
      const { data } = await importClaimsFile(file, include);
      toast.success(`${plural(data.added, "claim")} added.${data.leftOut ? ` ${plural(data.leftOut, "row")} left out.` : ""}`);
      onAdded();
    } catch (error) {
      // without an answer from the API the claims may have been saved all the same
      setCheck(null);
      setProblem(
        apiMessage(error, "We could not confirm whether the claims were added. Look for them in the claims list before uploading the file again."),
      );
    } finally {
      setBusy("");
    }
  };

  const wrong = check?.rows.filter((r) => r.errors.length) ?? [];
  const highlighted = check?.rows.filter((r) => r.highlighted && !r.errors.length) ?? [];
  const toAdd = check ? check.total - check.highlightedCount + include.length : 0;
  const toggle = (row: number) => setInclude((prev) => (prev.includes(row) ? prev.filter((n) => n !== row) : [...prev, row]));

  return (
    <Dialog open onOpenChange={() => busy !== "save" && onClose()}>
      <DialogContent className="flex max-h-[90vh] flex-col sm:max-w-3xl">
        <DialogHeader className="text-left">
          <DialogTitle>Upload claims from Excel</DialogTitle>
          <DialogDescription>
            Fill in the sample file and upload it. Every row becomes a new claim; claims already in the portal are not changed.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap items-center gap-3">
          <Button variant="outline" onClick={sample} disabled={Boolean(busy)}>
            <Download className="h-4 w-4" /> Download Sample
          </Button>
          <Button onClick={() => input.current?.click()} disabled={Boolean(busy)} className="bg-[#3E79D6] hover:bg-[#3368BD]">
            <FileSpreadsheet className="h-4 w-4" /> {file ? "Choose another file" : "Choose Excel file"}
          </Button>
          <input
            ref={input}
            type="file"
            accept=".xlsx"
            hidden
            data-testid="claims-file"
            onChange={(e) => {
              choose(e.target.files?.[0]);
              e.target.value = ""; // so the same file can be chosen again after a correction
            }}
          />
          {file && <span className="min-w-0 break-all text-sm text-gray-600">{file.name}</span>}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto" aria-live="polite">
          {busy === "check" && <p className="text-sm text-gray-600">Checking the file…</p>}
          {problem && <p className="rounded-md bg-red-50 p-3 text-sm text-red-800">{problem}</p>}

          {wrong.length > 0 && (
            <section>
              <h3 className="text-sm font-semibold text-red-800">
                {plural(wrong.length, "row needs", "rows need")} correction. Nothing has been saved.
              </h3>
              <p className="mt-1 text-sm text-gray-600">Correct these rows in the Excel file and upload it again.</p>
              <ul className="mt-2 divide-y rounded-md border">
                {wrong.map((r) => (
                  <li key={r.row} className="p-3 text-sm">
                    <RowName row={r} />
                    <ul className="mt-1 list-disc pl-5 text-red-800">
                      {r.errors.map((e) => (
                        <li key={e}>{e}</li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {highlighted.length > 0 && !wrong.length && (
            <section>
              <h3 className="text-sm font-semibold text-amber-900">
                {plural(highlighted.length, "row has", "rows have")} an external claim number that is already used
              </h3>
              <p className="mt-1 text-sm text-gray-600">These rows are left out. Tick the ones to add anyway.</p>
              <ul className="mt-2 divide-y rounded-md border">
                {highlighted.map((r) => (
                  <li key={r.row}>
                    <label className="flex cursor-pointer items-start gap-3 bg-amber-50 p-3 text-sm">
                      <Checkbox className="mt-0.5 bg-white" checked={include.includes(r.row)} onCheckedChange={() => toggle(r.row)} />
                      <span className="min-w-0">
                        <RowName row={r} />
                        <span className="mt-1 block text-gray-700">
                          External claim number {r.externalClaimNo}
                          {r.status && `, ${STATUS_NAMES[r.status as keyof typeof STATUS_NAMES] ?? r.status}`}
                        </span>
                        {r.inPortal.map((c) => (
                          <span key={c.refNumber} className="block text-amber-900">
                            In the portal: {c.refNumber}, {c.patient}, {c.hospital}
                          </span>
                        ))}
                        {r.inFile.length > 0 && (
                          <span className="block text-amber-900">
                            Also in this file: {r.inFile.length === 1 ? "row" : "rows"} {r.inFile.join(", ")}
                          </span>
                        )}
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {check && !wrong.length && !highlighted.length && (
            <p className="rounded-md bg-green-50 p-3 text-sm text-green-900">
              {plural(check.total, "claim")} checked, no errors found.
            </p>
          )}
        </div>

        <div className="flex flex-wrap justify-end gap-3 border-t pt-4">
          <Button variant="outline" onClick={onClose} disabled={busy === "save"}>
            Cancel
          </Button>
          <Button
            onClick={save}
            disabled={!check || wrong.length > 0 || toAdd === 0 || Boolean(busy)}
            className="bg-[#3E79D6] hover:bg-[#3368BD]"
          >
            {busy === "save" ? "Adding…" : check && !wrong.length ? `Add ${plural(toAdd, "claim")}` : "Add claims"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

const RowName = ({ row }: { row: ImportRow }) => (
  <span className="block break-words font-medium">
    Row {row.row}
    {(row.patient || row.hospital) && `: ${[row.patient, row.hospital].filter(Boolean).join(", ")}`}
  </span>
);
