import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { AdminSession } from "@/lib/adminStats";

/** Vrai si le compte a le rôle admin (table user_roles, jamais le profil). */
export const isAdminQueryOptions = (userId: string) =>
  queryOptions({
    queryKey: ["role", "admin", userId],
    staleTime: 5 * 60 * 1000,
    queryFn: async (): Promise<boolean> => {
      const { data, error } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", userId)
        .eq("role", "admin")
        .maybeSingle();
      if (error) throw error;
      return data !== null;
    },
  });

const PAGE = 1000;
const one = <T,>(value: T | T[] | null | undefined): T | null =>
  Array.isArray(value) ? (value[0] ?? null) : (value ?? null);

/**
 * Toutes les sessions terminées, tous surfeurs confondus. Les règles d'accès ne renvoient
 * les lignes des autres qu'à un admin : un surfeur n'obtiendrait que les siennes.
 */
export const adminSessionsQueryOptions = () =>
  queryOptions({
    queryKey: ["admin", "sessions"],
    staleTime: 60 * 1000,
    queryFn: async (): Promise<AdminSession[]> => {
      const sessions: AdminSession[] = [];
      for (let from = 0; ; from += PAGE) {
        const { data, error } = await supabase
          .from("sessions")
          .select(
            "id, user_id, spot_id, city, started_at, ended_at, duration_minutes, spots(name), profiles(display_name, practice_type), session_reports(products, pollution, swimmers_level, water_users_level, boats_fishing_level, boats_leisure_level, boats_sail_level), session_symptoms(symptoms)",
          )
          .eq("status", "completed")
          .order("started_at", { ascending: false })
          .order("id")
          .range(from, from + PAGE - 1);
        if (error) throw error;
        for (const row of data) {
          const report = one(row.session_reports);
          const profile = one(row.profiles);
          sessions.push({
            id: row.id,
            userId: row.user_id,
            displayName: profile?.display_name ?? "",
            practiceType: profile?.practice_type ?? "",
            spotId: row.spot_id,
            spotName: row.spots?.name ?? "",
            city: row.city ?? "",
            startedAt: row.started_at,
            endedAt: row.ended_at,
            durationMinutes: row.duration_minutes,
            report: report
              ? {
                  products: report.products ?? [],
                  pollution: report.pollution ?? [],
                  swimmers_level: report.swimmers_level,
                  water_users_level: report.water_users_level,
                  boats_fishing_level: report.boats_fishing_level,
                  boats_leisure_level: report.boats_leisure_level,
                  boats_sail_level: report.boats_sail_level,
                }
              : null,
            symptoms: one(row.session_symptoms)?.symptoms ?? null,
          });
        }
        if (data.length < PAGE) return sessions;
      }
    },
  });
