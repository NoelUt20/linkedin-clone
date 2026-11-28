"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, ExternalLink } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PdfUpload } from "@/components/profile/pdf-upload";
import { usePdfFile } from "@/components/profile/use-pdf-file";
import { attachPdf, detachPdf } from "@/lib/document-file";
import { generatePlaceholderDocument } from "@/lib/generate-placeholder-text";

// A placeholder PDF page: the document's generated filler text laid out like a page.
function DocumentPage({ document, page }) {
  // Rotate the filler paragraphs so each "page" in the viewer looks different.
  const offset = (page - 1) % document.paragraphs.length;
  const paragraphs = [
    ...document.paragraphs.slice(offset),
    ...document.paragraphs.slice(0, offset),
  ];
  return (
    <div className="relative aspect-[4/5] overflow-hidden bg-[#e9e5df] p-3">
      <div className="h-full overflow-hidden rounded-sm bg-white p-8 shadow-sm">
        {page === 1 && (
          <>
            <p className="mb-1.5 text-xl font-bold leading-tight text-neutral-900">
              {document.heading}
            </p>
            <div className="mb-2 h-px bg-neutral-900/15" />
          </>
        )}
        {paragraphs.map((paragraph, i) => (
          <p key={i} className="mb-3 text-[12px] leading-[1.4] text-neutral-600">
            {paragraph}
          </p>
        ))}
      </div>
      <span className="absolute bottom-2 right-2 rounded bg-black/70 px-1.5 py-0.5 text-[9px] font-medium text-white">
        Page {page}
      </span>
    </div>
  );
}

const thumbnailBox =
  "flex h-[74px] w-[112px] shrink-0 overflow-hidden rounded-lg bg-white ring-1 ring-foreground/15 sm:h-[88px] sm:w-[134px]";

// Landscape cover-page thumbnail shown under an experience/education entry,
// like the media attachments on a LinkedIn profile: the first page of the
// uploaded PDF, or a placeholder built from the generated text.
function DocumentThumbnail({ document, file }) {
  if (document.fileId && file.status === "ready") {
    return (
      <div className={thumbnailBox}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={file.pageUrls[0]} alt="" className="size-full object-cover object-top" />
      </div>
    );
  }
  if (document.fileId && file.status === "loading") {
    return <div className={`${thumbnailBox} animate-pulse bg-muted`} />;
  }
  return (
    <div
      className={`${thumbnailBox} flex-col items-center justify-center gap-[3px] px-3 text-center`}
    >
      <p className="text-[4px] leading-none text-neutral-500">{document.paragraphs[0].slice(0, 40)}</p>
      <p className="text-[6px] font-bold leading-tight text-neutral-900">{document.title}</p>
      <p className="text-[4.5px] font-semibold leading-tight text-neutral-700">{document.heading}</p>
      <p className="mt-1 text-[3.5px] leading-tight text-neutral-500">
        {document.paragraphs[1].slice(0, 90)}
      </p>
    </div>
  );
}

export function DocumentAttachment({ document }) {
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(1);
  const file = usePdfFile(document.fileId);
  const real = file.status === "ready";
  const total = real ? file.pageUrls.length : document.pageCount;

  // Opens the original PDF in a new tab. The address is released after a minute.
  const openOriginal = () => {
    const url = URL.createObjectURL(file.pdf);
    window.open(url, "_blank", "noopener");
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setPage(1);
          setOpen(true);
        }}
        className="mt-3 flex w-full items-center gap-3 rounded-lg text-left hover:opacity-90 sm:gap-4"
      >
        <DocumentThumbnail document={document} file={file} />
        <span className="min-w-0 flex-1 text-[0.875rem] font-semibold leading-snug text-foreground">{document.title}</span>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="pr-8">{document.title}</DialogTitle>
          </DialogHeader>
          <div className="overflow-hidden rounded-lg ring-1 ring-foreground/10">
            {real ? (
              <div className="flex max-h-[60vh] justify-center bg-neutral-200">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={file.pageUrls[page - 1]}
                  alt={`Page ${page} of ${total}`}
                  className="max-h-[60vh] w-auto max-w-full object-contain"
                />
              </div>
            ) : (
              <DocumentPage document={document} page={page} />
            )}
          </div>
          <div className="flex items-center justify-between gap-1 text-sm text-muted-foreground">
            {real ? (
              <Button variant="ghost" size="sm" onClick={openOriginal}>
                <ExternalLink className="size-4" />
                Open PDF
              </Button>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                aria-label="Previous page"
              >
                <ChevronLeft className="size-4" />
              </Button>
              {page} / {total}
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setPage((p) => Math.min(total, p + 1))}
                disabled={page === total}
                aria-label="Next page"
              >
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

// Checkbox + name field for the experience/education edit dialogs. Checking it
// attaches a document (a placeholder preview until a PDF is uploaded);
// unchecking removes it.
export function DocumentAttachmentField({ id, document, onChange }) {
  return (
    <div className="grid gap-2">
      <label className="flex items-center gap-2 text-sm text-foreground/90">
        <input
          type="checkbox"
          className="size-4"
          checked={document !== null}
          onChange={(e) =>
            onChange(e.target.checked ? { title: "", ...generatePlaceholderDocument() } : null)
          }
        />
        Attach a document
      </label>
      {document && (
        <>
          <PdfUpload
            fileName={document.fileName}
            onUploaded={(upload) => onChange(attachPdf(document, upload))}
            onRemove={() => onChange(detachPdf(document, generatePlaceholderDocument().pageCount))}
          />
          <div className="grid gap-1.5">
            <Label htmlFor={id}>Document name*</Label>
            <Input
              id={id}
              value={document.title}
              onChange={(e) => onChange({ ...document, title: e.target.value })}
              placeholder="e.g. Private Equity and the LBO process"
            />
          </div>
        </>
      )}
    </div>
  );
}

// A document with no name isn't worth showing — drop it on save.
export function cleanDocument(document) {
  return document?.title.trim() ? { ...document, title: document.title.trim() } : null;
}
