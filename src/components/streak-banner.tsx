import { useQuery } from "@tanstack/react-query";
import { useState } from "react";

import { streakLabel, streakStatus } from "@/lib/badges";
import { badgeSessionsQueryOptions } from "@/lib/badges-data";

/** Série de semaines consécutives, en grand en haut de l'onglet Session. */
export function StreakBanner({ userId }: { userId: string }) {
  const { data: sessions } = useQuery(badgeSessionsQueryOptions(userId));
  const [now] = useState(() => new Date());
  if (!sessions) return <div className="h-24 rounded-3xl bg-secondary" aria-hidden="true" />;

  const { weeks, currentWeekDone } = streakStatus(sessions, now);
  let hint: string;
  if (weeks === 0) hint = "Une session cette semaine et ta série démarre.";
  else if (currentWeekDone) hint = "Semaine validée. Continue la semaine prochaine !";
  else hint = "Surfe avant dimanche soir pour garder ta série.";

  return (
    <div className="bg-ocean rounded-3xl px-5 py-4 text-left text-primary-foreground">
      <p className="font-display text-3xl leading-tight font-extrabold">
        <span aria-hidden="true">🔥 </span>
        {streakLabel(weeks)}
      </p>
      <p className="mt-1 text-base font-semibold text-primary-foreground/90">{hint}</p>
    </div>
  );
}
