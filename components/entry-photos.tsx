"use client";

import { CameraIcon } from "@phosphor-icons/react/dist/ssr/Camera";
import { TrashIcon } from "@phosphor-icons/react/dist/ssr/Trash";
import { useEffect, useRef, useState } from "react";
import type { Lang } from "@/lib/engine/types";
import { t } from "@/lib/i18n";
import { addPhoto, deletePhoto, listPhotos, MAX_PHOTOS, type Photo } from "@/lib/photos";

export type PhotoTarget = Pick<Photo, "root" | "date" | "employerId">;
type Shown = { id: number; url: string };

// An entry's photos on its sheet: thumbnails, tap one to see it larger and delete it, and a button to add one, up to
// three. They are kept in this phone's browser only (lib/photos.ts), and are not part of the entry or its receipt.
export function EntryPhotos({ lang, mark, target }: { lang: Lang; mark: string; target: PhotoTarget }) {
  const { root } = target;
  const input = useRef<HTMLInputElement>(null);
  const urls = useRef<string[]>([]);
  const [shown, setShown] = useState<Shown[]>([]);
  const [viewing, setViewing] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  // Swaps the thumbnails for this entry's photos as they stand now, and frees the pictures they replace.
  const show = (all: Photo[] | null) => {
    const next = (all ?? []).filter((photo) => photo.root === root)
      .map((photo) => ({ id: photo.id, url: URL.createObjectURL(photo.blob) }));
    for (const url of urls.current) URL.revokeObjectURL(url);
    urls.current = next.map((photo) => photo.url);
    setShown(next);
  };
  const reload = () => listPhotos(mark).then(show);

  useEffect(() => {
    void listPhotos(mark).then(show);
    return () => {
      for (const url of urls.current) URL.revokeObjectURL(url);
      urls.current = [];
    };
    // show reads mark and root, which are what this effect follows.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mark, root]);

  const add = async (file: File) => {
    setBusy(true);
    setProblem(null);
    const result = await addPhoto(mark, target, file);
    if (result.ok) await reload();
    else setProblem(t(lang, result.reason === "full" ? "offPhotoFull" : result.reason === "unreadable" ? "offPhotoUnreadable" : "offPhotoNoRoom"));
    setBusy(false);
  };

  const remove = async (id: number) => {
    setBusy(true);
    setProblem(null);
    if (await deletePhoto(id)) {
      setViewing(null);
      await reload();
    } else {
      setProblem(t(lang, "offPhotoNoRoom"));
    }
    setBusy(false);
  };

  const big = shown.find((photo) => photo.id === viewing);
  return (
    <section className="dm-stack" aria-label={t(lang, "offPhotoTitle")}>
      <h3 className="label dm-2">{t(lang, "offPhotoTitle")}</h3>
      {shown.length > 0 && (
        <ul className="flex flex-wrap gap-3">
          {shown.map((photo) => (
            <li key={photo.id}>
              <button type="button" aria-label={t(lang, "offPhotoView")} aria-pressed={photo.id === viewing}
                className="dm-press block overflow-hidden rounded-lg border border-hairline aria-pressed:border-2 aria-pressed:border-signal"
                onClick={() => setViewing((was) => (was === photo.id ? null : photo.id))}>
                {/* A blob this phone made, so there is nothing for next/image to optimise. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo.url} alt="" className="size-20 object-cover" data-testid="photo-thumb" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {big && (
        <div className="dm-stack">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={big.url} alt="" className="max-h-[60vh] w-full rounded-lg object-contain" data-testid="photo-big" />
          <div className="dm-row-h flex-wrap">
            <button type="button" className="dm-btn dm-btn-secondary dm-press" onClick={() => setViewing(null)}>
              {t(lang, "close")}
            </button>
            <button type="button" className="dm-btn dm-btn-secondary dm-press" disabled={busy} onClick={() => void remove(big.id)}>
              <TrashIcon className="dm-i" weight="bold" aria-hidden />
              {t(lang, "offPhotoDelete")}
            </button>
          </div>
        </div>
      )}
      {shown.length < MAX_PHOTOS && (
        <>
          <input ref={input} type="file" accept="image/*" hidden data-testid="photo-input"
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) void add(file);
            }} />
          <button type="button" className="dm-btn dm-btn-secondary dm-press dm-self-start" disabled={busy}
            onClick={() => input.current?.click()}>
            <CameraIcon className="dm-i" weight="bold" aria-hidden />
            {t(lang, busy ? "moment" : "offPhotoAdd")}
          </button>
        </>
      )}
      {shown.length >= MAX_PHOTOS && <p className="dm-tag">{t(lang, "offPhotoFull")}</p>}
      <p className="dm-tag">{t(lang, "offPhotoNote")}</p>
      {problem !== null && <p className="dm-problem" role="alert">{problem}</p>}
    </section>
  );
}
