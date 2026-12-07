import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { BadgeIcon } from "@/components/badge-icon";
import { BADGE_CODES, BADGES, badgeProgress, progressLabel } from "@/lib/badges";
import { badgeSessionsQueryOptions, earnedBadgesQueryOptions } from "@/lib/badges-data";

const earnedDate = (iso: string) =>
  new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });

/** Tous les badges : obtenus en couleur avec leur date, les autres en gris avec leur progression. */
export function BadgeGrid({ userId }: { userId: string }) {
  const { data: earned } = useQuery(earnedBadgesQueryOptions(userId));
  const { data: sessions } = useQuery(badgeSessionsQueryOptions(userId));
  const [now] = useState(() => new Date());
  if (!earned || !sessions) return null;

  const data = { sessions, now };
  return (
    <section aria-labelledby="badges-title">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3">
        <h2 id="badges-title" className="font-display text-2xl font-extrabold">
          Mes badges
        </h2>
        <p className="text-lg font-extrabold tabular-nums">
          {earned.length}/{BADGE_CODES.length}
        </p>
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-3">
        {BADGE_CODES.map((code) => {
          const badge = BADGES[code];
          const got = earned.find((item) => item.code === code);
          const { current, target } = badgeProgress(code, data);
          return (
            <li
              key={code}
              className={
                got
                  ? "min-w-0 rounded-3xl border-2 border-primary bg-card p-4 text-center"
                  : "min-w-0 rounded-3xl border-2 border-dashed border-border bg-muted p-4 text-center"
              }
            >
              <span
                className={
                  got
                    ? "mx-auto flex size-16 items-center justify-center rounded-full bg-buoy text-buoy-foreground"
                    : "mx-auto flex size-16 items-center justify-center rounded-full bg-border text-muted-foreground"
                }
              >
                <BadgeIcon code={code} className="size-8" />
              </span>
              <h3 className="mt-2 text-lg leading-tight font-extrabold text-balance">{badge.name}</h3>
              {got ? (
                <p className="mt-1 text-base font-semibold text-muted-foreground">
                  <span className="sr-only">Obtenu le </span>
                  {earnedDate(got.earnedAt)}
                </p>
              ) : (
                <>
                  <p className="mt-1 text-base leading-snug text-muted-foreground text-balance">
                    {badge.condition}
                  </p>
                  <div
                    className="mt-2 h-2 rounded-full bg-border"
                    role="presentation"
                  >
                    <div
                      className="h-2 rounded-full bg-primary"
                      style={{ width: `${(current / target) * 100}%` }}
                    />
                  </div>
                  <p className="mt-1 text-base font-extrabold tabular-nums">
                    {progressLabel(code, data)}
                  </p>
                </>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
