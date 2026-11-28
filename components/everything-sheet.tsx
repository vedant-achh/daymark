"use client";

import { CalendarCheckIcon } from "@phosphor-icons/react/dist/ssr/CalendarCheck";
import { CaretRightIcon } from "@phosphor-icons/react/dist/ssr/CaretRight";
import { ListIcon } from "@phosphor-icons/react/dist/ssr/List";
import { ListBulletsIcon } from "@phosphor-icons/react/dist/ssr/ListBullets";
import { UsersThreeIcon } from "@phosphor-icons/react/dist/ssr/UsersThree";
import Link from "next/link";
import { Drawer, DrawerContent, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import type { Lang, PackId } from "@/lib/engine/types";
import { screenLang, t } from "@/lib/i18n";
import { packs } from "@/lib/packs";

// Home's "सब कुछ": a sheet listing every screen. The employers screen takes the pack's name for them.
export function EverythingSheet({ lang, pack }: { lang: Lang; pack: PackId }) {
  const screens = [
    { href: "/log", label: t(lang, "log"), Icon: ListBulletsIcon },
    { href: "/employers", label: t(lang, "employers", { noun: packs[pack].employerNoun[screenLang(lang)] }), Icon: UsersThreeIcon },
    { href: "/board", label: t(lang, "board"), Icon: CalendarCheckIcon },
  ];
  return (
    <Drawer>
      <DrawerTrigger className="dm-btn dm-btn-quiet dm-press">
        {t(lang, "everything")}
        <ListIcon className="dm-i" weight="bold" aria-hidden />
      </DrawerTrigger>
      <DrawerContent>
        <div className="dm-sheet-body">
          <span className="dm-grab" aria-hidden="true" />
          <DrawerTitle className="title">{t(lang, "everything")}</DrawerTitle>
          <ul className="dm-list">
            {screens.map(({ href, label, Icon }) => (
              <li key={href}>
                <Link href={href} className="dm-lrow dm-press">
                  <Icon className="dm-i dm-i-28" weight="bold" aria-hidden />
                  <span className="body">{label}</span>
                  <CaretRightIcon className="dm-i dm-i-3" weight="bold" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
