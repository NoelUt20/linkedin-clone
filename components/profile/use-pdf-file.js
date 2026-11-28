"use client";

import { useEffect, useState } from "react";

import { getFile } from "@/lib/file-store";

const NONE = { status: "none", pageUrls: [], pdf: null };
const LOADING = { status: "loading", pageUrls: [], pdf: null };

// Loads an uploaded PDF's saved pages (as image URLs) and its original file.
// status: "none" (no fileId), "loading", "ready", or "missing" (the browser no
// longer has it, e.g. site data was cleared) — callers fall back to a placeholder.
export function usePdfFile(fileId) {
  const [loaded, setLoaded] = useState({ id: null, ...LOADING });

  useEffect(() => {
    if (!fileId) return undefined;
    let cancelled = false;
    let urls = [];
    getFile(fileId)
      .then((record) => {
        if (cancelled) return;
        if (!record) {
          setLoaded({ id: fileId, status: "missing", pageUrls: [], pdf: null });
          return;
        }
        urls = record.pages.map((page) => URL.createObjectURL(page));
        setLoaded({ id: fileId, status: "ready", pageUrls: urls, pdf: record.pdf });
      })
      .catch(() => {
        if (!cancelled) setLoaded({ id: fileId, status: "missing", pageUrls: [], pdf: null });
      });
    return () => {
      cancelled = true;
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [fileId]);

  if (!fileId) return NONE;
  return loaded.id === fileId ? loaded : LOADING;
}
