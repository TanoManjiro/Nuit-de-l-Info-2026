import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import { hasPollution, hasSymptoms } from "@/lib/report";
import { PHOTO_BUCKET } from "@/lib/report-data";

export interface HistorySession {
  id: string;
  spotName: string | null;
  startedAt: string;
  durationMinutes: number | null;
  hasReport: boolean;
  pollutionReported: boolean;
  symptomsReported: boolean;
}

// Une fiche par session : selon le cas, la relation arrive seule ou dans une liste.
const one = <T,>(value: T | T[] | null | undefined): T | null =>
  Array.isArray(value) ? (value[0] ?? null) : (value ?? null);

/** Toutes les sessions terminées du surfeur, la plus récente en premier. */
export const historyQueryOptions = (userId: string) =>
  queryOptions({
    queryKey: ["sessions", "history", userId],
    queryFn: async (): Promise<HistorySession[]> => {
      const { data, error } = await supabase
        .from("sessions")
        .select(
          "id, city, started_at, duration_minutes, spots(name), session_reports(pollution), session_symptoms(symptoms)",
        )
        .eq("user_id", userId)
        .eq("status", "completed")
        .order("started_at", { ascending: false })
        .limit(1000);
      if (error) throw error;
      return data.map((row) => {
        const report = one(row.session_reports);
        return {
          id: row.id,
          spotName: row.spots?.name ?? row.city ?? null,
          startedAt: row.started_at,
          durationMinutes: row.duration_minutes,
          hasReport: report !== null,
          pollutionReported: hasPollution(report?.pollution),
          symptomsReported: hasSymptoms(one(row.session_symptoms)?.symptoms),
        };
      });
    },
  });

/** Symptômes déclarés pour une session, ou null si rien n'a encore été déclaré. */
export const symptomsQueryOptions = (sessionId: string) =>
  queryOptions({
    queryKey: ["sessions", "symptoms", sessionId],
    queryFn: async (): Promise<string[] | null> => {
      const { data, error } = await supabase
        .from("session_symptoms")
        .select("symptoms")
        .eq("session_id", sessionId)
        .maybeSingle();
      if (error) throw error;
      return data ? data.symptoms : null;
    },
  });

/** Adresse temporaire (1 h) pour afficher une photo de l'espace privé. */
export const photoUrlQueryOptions = (path: string) =>
  queryOptions({
    queryKey: ["sessions", "photo", path],
    staleTime: 50 * 60 * 1000,
    queryFn: async (): Promise<string> => {
      const { data, error } = await supabase.storage.from(PHOTO_BUCKET).createSignedUrl(path, 3600);
      if (error) throw error;
      return data.signedUrl;
    },
  });
