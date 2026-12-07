import { queryOptions, type QueryClient } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import {
  evaluateBadges,
  isBadgeCode,
  newBadges,
  type BadgeCode,
  type BadgeSession,
} from "@/lib/badges";

const one = <T,>(value: T | T[] | null | undefined): T | null =>
  Array.isArray(value) ? (value[0] ?? null) : (value ?? null);

/** Les sessions terminées du surfeur, avec ce qu'il faut pour la série et les badges. */
export const badgeSessionsQueryOptions = (userId: string) =>
  queryOptions({
    queryKey: ["sessions", "badges", userId],
    queryFn: async (): Promise<BadgeSession[]> => {
      const { data, error } = await supabase
        .from("sessions")
        .select("started_at, duration_minutes, session_reports(products, pollution), session_symptoms(symptoms)")
        .eq("user_id", userId)
        .eq("status", "completed")
        .order("started_at", { ascending: false })
        .limit(1000);
      if (error) throw error;
      return data.map((row) => {
        const report = one(row.session_reports);
        return {
          startedAt: row.started_at,
          durationMinutes: row.duration_minutes,
          report: report
            ? { products: report.products ?? [], pollution: report.pollution ?? [] }
            : null,
          symptoms: one(row.session_symptoms)?.symptoms ?? null,
        };
      });
    },
  });

export interface EarnedBadge {
  code: BadgeCode;
  earnedAt: string;
}

export const earnedBadgesQueryOptions = (userId: string) =>
  queryOptions({
    queryKey: ["badges", userId],
    queryFn: async (): Promise<EarnedBadge[]> => {
      const { data, error } = await supabase
        .from("user_badges")
        .select("badge_code, earned_at")
        .eq("user_id", userId);
      if (error) throw error;
      return data.flatMap((row) =>
        isBadgeCode(row.badge_code) ? [{ code: row.badge_code, earnedAt: row.earned_at }] : [],
      );
    },
  });

/**
 * Relit les sessions et les badges, puis enregistre les badges nouvellement mérités.
 * Renvoie uniquement ceux que CET appel a enregistrés : un badge déjà en base (ou enregistré au
 * même moment par un autre onglet) est ignoré, il n'est donc fêté qu'une seule fois.
 */
export async function awardNewBadges(queryClient: QueryClient, userId: string): Promise<BadgeCode[]> {
  const [sessions, earned] = await Promise.all([
    queryClient.fetchQuery({ ...badgeSessionsQueryOptions(userId), staleTime: 0 }),
    queryClient.fetchQuery({ ...earnedBadgesQueryOptions(userId), staleTime: 0 }),
  ]);
  const codes = newBadges(
    evaluateBadges({ sessions, now: new Date() }),
    earned.map((badge) => badge.code),
  );
  if (codes.length === 0) return [];

  const { data, error } = await supabase
    .from("user_badges")
    .upsert(
      codes.map((code) => ({ user_id: userId, badge_code: code })),
      { onConflict: "user_id,badge_code", ignoreDuplicates: true },
    )
    .select("badge_code");
  if (error) throw error;
  await queryClient.invalidateQueries({ queryKey: earnedBadgesQueryOptions(userId).queryKey });
  return data.flatMap((row) => (isBadgeCode(row.badge_code) ? [row.badge_code] : []));
}

/**
 * Enregistre le badge de fin de mission CyberDéfis. Renvoie ["cyber_escape"] seulement si CET appel
 * l'a enregistré : revenir sur la page finale ne le fête pas deux fois.
 */
export async function awardCyberBadge(queryClient: QueryClient, userId: string): Promise<BadgeCode[]> {
  const { data, error } = await supabase
    .from("user_badges")
    .upsert([{ user_id: userId, badge_code: "cyber_escape" }], {
      onConflict: "user_id,badge_code",
      ignoreDuplicates: true,
    })
    .select("badge_code");
  if (error) throw error;
  await queryClient.invalidateQueries({ queryKey: earnedBadgesQueryOptions(userId).queryKey });
  return data.flatMap((row) => (isBadgeCode(row.badge_code) ? [row.badge_code] : []));
}
