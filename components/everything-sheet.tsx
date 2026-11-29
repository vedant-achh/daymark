"use client";

import { CaretRightIcon } from "@phosphor-icons/react/dist/ssr/CaretRight";
import { CertificateIcon } from "@phosphor-icons/react/dist/ssr/Certificate";
import { FilesIcon } from "@phosphor-icons/react/dist/ssr/Files";
import { GearSixIcon } from "@phosphor-icons/react/dist/ssr/GearSix";
import { InfoIcon } from "@phosphor-icons/react/dist/ssr/Info";
import { ListIcon } from "@phosphor-icons/react/dist/ssr/List";
import { ListBulletsIcon } from "@phosphor-icons/react/dist/ssr/ListBullets";
import { QuestionIcon } from "@phosphor-icons/react/dist/ssr/Question";
import { ShieldCheckIcon } from "@phosphor-icons/react/dist/ssr/ShieldCheck";
import { UsersThreeIcon } from "@phosphor-icons/react/dist/ssr/UsersThree";
import Link from "next/link";
import { Drawer, DrawerContent, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import type { Lang, PackId } from "@/lib/engine/types";
import { screenLang, t } from "@/lib/i18n";
import { packs } from "@/lib/packs";
import { useSheet } from "@/lib/use-sheet";

// Home's "सब कुछ": a sheet listing every screen. The employers screen takes the pack's name for them.
export function EverythingSheet({ lang, pack }: { lang: Lang; pack: PackId }) {
  const sheet = useSheet("everything");
  const screens = [
    { href: "/log", label: t(lang, "log"), Icon: ListBulletsIcon },
    { href: "/employers", label: t(lang, "employers", { noun: packs[pack].employerNoun[screenLang(lang)] }), Icon: UsersThreeIcon },
    { href: "/board", label: t(lang, "board"), Icon: CertificateIcon },
    { href: "/documents", label: t(lang, "docsTitle"), Icon: FilesIcon },
    { href: "/privacy", label: t(lang, "privTitle"), Icon: ShieldCheckIcon },
    { href: "/help", label: t(lang, "helpTitle"), Icon: QuestionIcon },
    { href: "/settings", label: t(lang, "setTitle"), Icon: GearSixIcon },
    { href: "/about", label: t(lang, "aboutTitle"), Icon: InfoIcon },
  ];
  return (
    <Drawer open={sheet.open} onOpenChange={sheet.onOpenChange}>
      <DrawerTrigger className="dm-btn dm-btn-quiet dm-press">
        {t(lang, "everything")}
        <ListIcon className="dm-i" weight="bold" aria-hidden />
      </DrawerTrigger>
      <DrawerContent finalFocus={sheet.finalFocus}>
        <div className="dm-sheet-body">
          <span className="dm-grab" aria-hidden="true" />
          <DrawerTitle className="title">{t(lang, "everything")}</DrawerTitle>
          <ul className="dm-list">
            {screens.map(({ href, label, Icon }) => (
              <li key={href}>
                <Link href={href} className="dm-lrow dm-press">
                  <Icon className="dm-i dm-i-28" weight="bold" aria-hidden />
                  <span className="body">{label}</span>
                  <CaretRightIcon className="dm-i dm-i-3 dm-i-flip" weight="bold" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
