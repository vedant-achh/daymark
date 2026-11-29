"use client";

import { CameraIcon } from "@phosphor-icons/react/dist/ssr/Camera";
import { useEffect, useState } from "react";
import type { Lang } from "@/lib/engine/types";
import { t } from "@/lib/i18n";
import { onPhotosChanged, photoCounts } from "@/lib/photos";

// A Log row's small camera and the number of photos kept for its entry on this phone. It shows nothing for none.
export function PhotoBadge({ lang, mark, root }: { lang: Lang; mark: string; root: number }) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let live = true;
    const load = () => void photoCounts(mark).then((byRoot) => { if (live) setCount(byRoot.get(root) ?? 0); });
    load();
    const off = onPhotosChanged(load);
    return () => {
      live = false;
      off();
    };
  }, [mark, root]);
  if (count === 0) return null;
  return (
    <span className="dm-row-h gap-1">
      <CameraIcon className="dm-i size-[18px]" weight="bold" aria-hidden />
      <span aria-hidden>{count}</span>
      <span className="sr-only">{t(lang, "offPhotoCount", { count })}</span>
    </span>
  );
}
