"use client";

import { useRef, useState } from "react";
import { FileText, Upload, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { saveFile } from "@/lib/file-store";
import { PdfError, readPdf } from "@/lib/pdf";

// "Upload PDF" control for a document attachment. Reads the PDF, stores it in
// the browser, and reports the details to keep with the attachment:
// onUploaded({ fileId, fileName, pageCount, aspect }). `fileName` is the PDF
// currently attached, if any.
export function PdfUpload({ fileName, onUploaded, onRemove }) {
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError("");
    setBusy(true);
    try {
      if (file.type !== "application/pdf" && !/\.pdf$/i.test(file.name)) {
        throw new PdfError("Choose a PDF file.");
      }
      const { pageCount, pages, aspect } = await readPdf(file);
      const fileId = `file-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      await saveFile({
        id: fileId,
        name: file.name,
        size: file.size,
        pdf: file,
        pages,
        pageCount,
        aspect,
        createdAt: Date.now(),
      });
      onUploaded({ fileId, fileName: file.name, pageCount, aspect });
    } catch (err) {
      if (!(err instanceof PdfError)) console.error("Uploading the PDF failed", err);
      setError(
        err instanceof PdfError
          ? err.message
          : err?.name === "QuotaExceededError"
            ? "Not enough browser storage for this file."
            : "Couldn't read that file as a PDF."
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-1.5">
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={handleFile}
      />
      {fileName ? (
        <div className="flex items-center gap-2 rounded-lg border border-border py-1 pl-3 pr-1 text-sm">
          <FileText className="size-4 shrink-0 text-[#c4302b]" />
          <span className="min-w-0 flex-1 truncate">{fileName}</span>
          <Button variant="ghost" size="icon" onClick={onRemove} aria-label="Remove PDF">
            <X className="size-4" />
          </Button>
        </div>
      ) : (
        <>
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
          >
            <Upload className="size-4" />
            {busy ? "Reading PDF…" : "Upload PDF"}
          </Button>
          <p className="text-xs text-muted-foreground">
            Or skip it for a placeholder preview. Files stay in this browser; nothing is sent to a server.
          </p>
        </>
      )}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
