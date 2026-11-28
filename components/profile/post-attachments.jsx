"use client";

import { useRef, useState } from "react";
import { ChevronRight, Newspaper } from "lucide-react";

import { EntryLogo } from "@/components/profile/section-card";
import { usePdfFile } from "@/components/profile/use-pdf-file";
import { logoUrl } from "@/lib/logo";
import { hostname } from "@/lib/url";
import { cn } from "@/lib/utils";

const pageBox = "relative w-[78%] shrink-0 overflow-hidden rounded-lg";

// Where a page snaps when swiping. The last page can't reach the left edge, so it
// snaps to the right one; otherwise scroll snapping would keep it from ever being
// fully shown.
const snapFor = (page, total) => (page === total ? "snap-end" : "snap-start");

// One page of an uploaded PDF: its rendered image at the document's own proportions
// (an empty block while it loads).
function PdfPage({ src, aspect, page, total }) {
  return (
    <div
      aria-label={`Page ${page} of ${total}`}
      style={{ aspectRatio: aspect }}
      className={cn(pageBox, "bg-white", snapFor(page, total), !src && "animate-pulse bg-muted")}
    >
      {src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="size-full object-contain" />
      )}
    </div>
  );
}

// One page of a placeholder document. The first is a cover (the document's name set
// large); the rest rotate through the generated filler text.
function CarouselPage({ doc, page, total }) {
  const paragraphs = doc.paragraphs;
  return (
    <div
      aria-label={`Page ${page} of ${total}`}
      className={cn(pageBox, "aspect-[4/5] bg-[#f4f1ea] p-5 text-neutral-900", snapFor(page, total))}
    >
      {page === 1 ? (
        <div className="flex h-full flex-col justify-between pt-9">
          <p className="line-clamp-4 break-words font-serif text-4xl leading-[1.05]">{doc.title}</p>
          <p className="flex items-start gap-2 text-[13px] leading-snug">
            <span className="mt-1 size-2.5 shrink-0 rounded-full bg-yellow-400" />
            {paragraphs[0]}
          </p>
        </div>
      ) : (
        <div className="flex h-full flex-col justify-center gap-3">
          {page === 2 && <p className="font-serif text-2xl leading-tight">{doc.heading}</p>}
          <p className="text-[13px] leading-snug text-neutral-700">
            {paragraphs[(page - 1) % paragraphs.length]}
          </p>
        </div>
      )}
      <span className="absolute bottom-3 right-4 text-[11px] text-neutral-500">
        {page}/{total}
      </span>
    </div>
  );
}

// The swipeable document preview under a post: pages side by side with the
// next one peeking in, a "Name · N pages" badge, and a next button.
export function DocumentCarousel({ doc }) {
  const scroller = useRef(null);
  const [atEnd, setAtEnd] = useState(false);
  const file = usePdfFile(doc.fileId);
  // A PDF whose file the browser no longer has falls back to the placeholder pages.
  const isPdf = Boolean(doc.fileId) && file.status !== "missing";
  const total = Math.max(1, file.status === "ready" ? file.pageUrls.length : doc.pageCount);
  const aspect = doc.aspect ?? 4 / 5;

  const handleScroll = (e) => {
    const el = e.currentTarget;
    setAtEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 8);
  };

  const next = () => {
    const el = scroller.current;
    el?.scrollBy({ left: el.clientWidth * 0.78, behavior: "smooth" });
  };

  return (
    <div className="relative mt-3">
      <div
        ref={scroller}
        onScroll={handleScroll}
        role="group"
        aria-label={`${doc.title}, document`}
        tabIndex={0}
        className="flex snap-x snap-mandatory gap-2 overflow-x-auto rounded-lg outline-none [scrollbar-width:none] focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-scrollbar]:hidden"
      >
        {Array.from({ length: total }, (_, i) =>
          isPdf ? (
            <PdfPage key={i} src={file.pageUrls[i]} aspect={aspect} page={i + 1} total={total} />
          ) : (
            <CarouselPage key={i} doc={doc} page={i + 1} total={total} />
          )
        )}
      </div>
      <span className="pointer-events-none absolute left-3 top-3 max-w-[70%] truncate rounded-lg bg-black/70 px-2.5 py-1 text-sm font-semibold text-white">
        {doc.title} · {doc.pageCount} {doc.pageCount === 1 ? "page" : "pages"}
      </span>
      {total > 1 && !atEnd && (
        <button
          type="button"
          onClick={next}
          aria-label="Next page"
          className="absolute right-3 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-neutral-900 shadow-md hover:bg-white print:hidden"
        >
          <ChevronRight className="size-6" />
        </button>
      )}
    </div>
  );
}

// A link preview: the site's icon on a tinted block, then the title and host.
export function ArticleCard({ article }) {
  const host = hostname(article.url);
  return (
    <a
      href={article.url}
      target="_blank"
      rel="noopener noreferrer"
      className="mt-3 block overflow-hidden rounded-lg ring-1 ring-foreground/15 hover:bg-foreground/5"
    >
      <div className="flex h-32 items-center justify-center bg-muted">
        <EntryLogo
          logo={logoUrl(host)}
          fallback={<Newspaper className="size-8 text-muted-foreground" />}
          className="size-16 rounded-lg"
        />
      </div>
      <div className="p-3">
        <p className="line-clamp-2 text-base font-semibold text-foreground">
          {article.title || host}
        </p>
        {article.title && <p className="truncate text-sm text-muted-foreground">{host}</p>}
      </div>
    </a>
  );
}
