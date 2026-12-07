import { useQuery } from "@tanstack/react-query";
import { getRouteApi, Link, useLocation } from "@tanstack/react-router";
import {
  ChartColumn,
  ChevronRight,
  Fish,
  History,
  Languages,
  MapPin,
  Menu,
  MoonStar,
  ShoppingBag,
  Terminal,
  TrainFront,
  UserRound,
  Waves,
  X,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";

import { useCrossing } from "@/components/crossing-provider";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import { isAdminQueryOptions } from "@/lib/admin-data";
import type { I18nKey } from "@/lib/i18n";

type Tab = { to: string; label: I18nKey; icon: LucideIcon };

// Quatre onglets autour du bouton menu central.
const LEFT_TABS: Tab[] = [
  { to: "/spots", label: "nav.spots", icon: MapPin },
  { to: "/session", label: "nav.session", icon: Waves },
];
const RIGHT_TABS: Tab[] = [
  { to: "/historique", label: "nav.history", icon: History },
  { to: "/profil", label: "nav.profile", icon: UserRound },
];

type MenuEntry = { to: string; label: I18nKey; hint: I18nKey; icon: LucideIcon };

const MENU_ENTRIES: MenuEntry[] = [
  { to: "/evenement", label: "menu.event", hint: "menu.eventHint", icon: TrainFront },
  { to: "/cyberdefis", label: "menu.cyber", hint: "menu.cyberHint", icon: Terminal },
  { to: "/boutique", label: "menu.shop", hint: "menu.shopHint", icon: ShoppingBag },
];
const ADMIN_ENTRY: MenuEntry = {
  to: "/admin",
  label: "menu.admin",
  hint: "menu.adminHint",
  icon: ChartColumn,
};

const layout = getRouteApi("/_authenticated");

const tabClass =
  "flex h-16 flex-col items-center justify-center gap-1 rounded-2xl text-muted-foreground transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden data-[status=active]:bg-primary data-[status=active]:text-primary-foreground";

export function TabBar() {
  const { user } = layout.useRouteContext();
  const { t, remous } = useCrossing();
  // L'entrée n'est qu'un raccourci : l'accès aux données est décidé par les règles de la base.
  const { data: isAdmin } = useQuery(isAdminQueryOptions(user.id));
  const entries = isAdmin ? [...MENU_ENTRIES, ADMIN_ENTRY] : MENU_ENTRIES;

  const renderTab = ({ to, label, icon: Icon }: Tab) => (
    <li key={to} className="min-w-0">
      <Link to={to} className={tabClass}>
        <Icon className="size-7" strokeWidth={2.25} aria-hidden="true" />
        <span className="max-w-full truncate text-xs leading-none font-bold">{t(label)}</span>
      </Link>
    </li>
  );

  return (
    <nav
      aria-label={t("nav.label")}
      className={`shadow-float fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-md border-t-2 border-border bg-card pb-[env(safe-area-inset-bottom)] ${remous ? "remous" : ""}`}
    >
      <ul className="grid grid-cols-5 gap-1 p-2">
        {LEFT_TABS.map(renderTab)}
        <li className="flex min-w-0 justify-center">
          <MenuButton entries={entries} />
        </li>
        {RIGHT_TABS.map(renderTab)}
      </ul>
    </nav>
  );
}

function MenuButton({ entries }: { entries: MenuEntry[] }) {
  const { t, tunnel, aquatic, lang, setTunnel, setAquatic, setLang } = useCrossing();
  const [open, setOpen] = useState(false);
  const pathname = useLocation({ select: (location) => location.pathname });
  const inMenu = entries.some((entry) => pathname.startsWith(entry.to));

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        aria-label={t("nav.menuOpen")}
        className={`-mt-7 flex size-16 cursor-pointer flex-col items-center justify-center rounded-full border-4 border-card shadow-lg transition-transform focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden active:scale-95 ${
          open || inMenu ? "bg-buoy text-buoy-foreground" : "bg-primary text-primary-foreground"
        }`}
      >
        {open ? (
          <X className="size-8" strokeWidth={2.5} aria-hidden="true" />
        ) : (
          <Menu className="size-8" strokeWidth={2.5} aria-hidden="true" />
        )}
        <span className="sr-only">{t("nav.menu")}</span>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="center"
        sideOffset={14}
        collisionPadding={12}
        className="w-[min(20rem,calc(100vw-1.5rem))] rounded-[2rem] border-2 border-border p-3 shadow-xl"
      >
        <ul className="space-y-1.5">
          {entries.map(({ to, label, hint, icon: Icon }) => (
            <li key={to}>
              <Link
                to={to}
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 rounded-full px-2 py-2 transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden data-[status=active]:bg-primary data-[status=active]:text-primary-foreground"
              >
                <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
                  <Icon className="size-6" strokeWidth={2.25} aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-base leading-tight font-bold">{t(label)}</span>
                  <span className="block truncate text-sm opacity-75">{t(hint)}</span>
                </span>
                <ChevronRight className="size-5 shrink-0 opacity-60" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>

        <div className="mt-3 space-y-2 border-t-2 border-border pt-3">
          <label className="flex cursor-pointer items-center gap-3 rounded-full px-2 py-1.5 hover:bg-secondary">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
              <MoonStar className="size-6" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-base leading-tight font-bold">{t("menu.tunnel")}</span>
              <span className="block text-sm opacity-75">{t("menu.tunnelHint")}</span>
            </span>
            <Switch checked={tunnel} onCheckedChange={setTunnel} aria-label={t("menu.tunnel")} />
          </label>

          <label className="flex cursor-pointer items-center gap-3 rounded-full px-2 py-1.5 hover:bg-secondary">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
              <Fish className="size-6" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-base leading-tight font-bold">{t("menu.aquatic")}</span>
              <span className="block text-sm opacity-75">{t("menu.aquaticHint")}</span>
            </span>
            <Switch checked={aquatic} onCheckedChange={setAquatic} aria-label={t("menu.aquatic")} />
          </label>

          <div className="flex items-center gap-3 px-2 py-1.5">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
              <Languages className="size-6" aria-hidden="true" />
            </span>
            <span className="flex-1 text-base font-bold">{t("menu.language")}</span>
            <div
              role="group"
              aria-label={t("menu.language")}
              className="flex rounded-full bg-secondary p-1"
            >
              {(["fr", "en"] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  aria-pressed={lang === code}
                  onClick={() => lang !== code && setLang(code)}
                  className={`h-9 cursor-pointer rounded-full px-3 text-sm font-bold transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden ${
                    lang === code ? "bg-primary text-primary-foreground" : "text-muted-foreground"
                  }`}
                >
                  {code === "fr" ? "🇫🇷 FR" : "🇬🇧 EN"}
                </button>
              ))}
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
