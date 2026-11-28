// A document attachment is a placeholder (generated filler text) until a PDF is
// uploaded; then it also carries { fileId, fileName, aspect } pointing at the
// file kept in the browser (see lib/file-store.js).

// Attach an uploaded PDF. An empty name is filled in from the file name.
export function attachPdf(doc, { fileId, fileName, pageCount, aspect }) {
  const title = doc.title.trim() ? doc.title : fileName.replace(/\.pdf$/i, "");
  return { ...doc, fileId, fileName, pageCount, aspect, title };
}

// Go back to the placeholder preview, which shows `pageCount` generated pages.
export function detachPdf(doc, pageCount) {
  const next = { ...doc, pageCount };
  delete next.fileId;
  delete next.fileName;
  delete next.aspect;
  return next;
}
