"use client";

import { useEffect, useRef, useState } from "react";
import { dirOf } from "@/lib/engine/languages";
import type { Lang } from "@/lib/engine/types";
import { LOCALE, t } from "@/lib/i18n";
import { holdPrint, listPhotos, type Photo } from "@/lib/photos";

// The case summary's photo page, added on this phone from the photos kept here (lib/photos.ts). The saved document never
// holds them, so a copy sent or printed elsewhere has none. It reads IndexedDB and nothing else, so it works offline.
// It holds the print dialog back until its pictures are drawn.
export function CasePhotos({ lang, mark, employerId, employerName }: { lang: Lang; mark: string; employerId: string; employerName: string }) {
  const [photos, setPhotos] = useState<(Photo & { url: string })[] | null>(null);
  const page = useRef<HTMLElement>(null);

  useEffect(() => {
    holdPrint();
    let live = true;
    const urls: string[] = [];
    void (async () => {
      const mine = ((await listPhotos(mark)) ?? []).filter((photo) => photo.employerId === employerId)
        .toSorted((a, b) => a.date.localeCompare(b.date) || a.addedAt - b.addedAt);
      const next = mine.map((photo) => {
        const url = URL.createObjectURL(photo.blob);
        urls.push(url);
        return { ...photo, url };
      });
      if (live) setPhotos(next);
    })();
    return () => {
      live = false;
      for (const url of urls) URL.revokeObjectURL(url);
    };
  }, [mark, employerId]);

  // Once the pictures are in the page and decoded, the print dialog may open.
  useEffect(() => {
    if (photos === null) return;
    const images = [...(page.current?.querySelectorAll("img") ?? [])];
    void Promise.all(images.map((image) => image.decode().catch(() => undefined))).then(() => holdPrint()());
  }, [photos]);

  if (!photos || photos.length === 0) return null;
  const day = new Intl.DateTimeFormat(LOCALE[lang], { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  return (
    <div className="dm-doc-pages dm-doc-photos">
      <article ref={page} className="dm-doc" lang={lang} dir={dirOf(lang)}>
        <h2 className="dm-doc-text">{t(lang, "offPhotoTitle")}</h2>
        <ul className="dm-photo-grid">
          {photos.map((photo) => (
            <li key={photo.id}>
              <figure>
                {/* A blob this phone made, so there is nothing for next/image to optimise. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo.url} alt="" />
                <figcaption className="dm-doc-note"><bdi>{day.format(Date.parse(`${photo.date}T00:00:00Z`))}</bdi> · <bdi>{employerName}</bdi></figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </article>
    </div>
  );
}
