// Turns an uploaded PDF into an image per page, so it can be shown the way
// LinkedIn shows a document: as a swipeable set of pages.
export const MAX_PDF_BYTES = 25 * 1024 * 1024;
export const MAX_PREVIEW_PAGES = 50;
const PAGE_WIDTH = 720; // px; plenty for a phone screen at 2-3x

// A problem worth showing to the user as-is.
export class PdfError extends Error {}

// Resolves { pageCount, pages: Blob[] (JPEG, first MAX_PREVIEW_PAGES), aspect }
// where aspect is the first page's width / height.
export async function readPdf(file) {
  if (file.size > MAX_PDF_BYTES) throw new PdfError("That file is over 25 MB.");

  // Loaded on demand: pdf.js is large and only needed when someone uploads.
  const pdfjs = await import("pdfjs-dist");
  const worker = new Worker(new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url), {
    type: "module",
  });

  try {
    const task = pdfjs.getDocument({
      data: new Uint8Array(await file.arrayBuffer()),
      worker: new pdfjs.PDFWorker({ port: worker }),
    });
    let pdf;
    try {
      pdf = await task.promise;
    } catch (error) {
      console.error("Reading the PDF failed", error);
      throw new PdfError(
        error?.name === "PasswordException"
          ? "That PDF is password protected."
          : "Couldn't read that file as a PDF."
      );
    }

    const pages = [];
    let aspect = 1;
    const rendered = Math.min(pdf.numPages, MAX_PREVIEW_PAGES);
    for (let number = 1; number <= rendered; number++) {
      const page = await pdf.getPage(number);
      const natural = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: PAGE_WIDTH / natural.width });
      if (number === 1) aspect = natural.width / natural.height;

      const canvas = document.createElement("canvas");
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      await page.render({ canvas, viewport, background: "white" }).promise;
      pages.push(await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.82)));
      page.cleanup();
    }
    const pageCount = pdf.numPages;
    await task.destroy();
    return { pageCount, pages, aspect };
  } finally {
    worker.terminate();
  }
}
