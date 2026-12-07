import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { photoPath, type ReportValues } from "@/lib/report";

export type SessionReport = Tables<"session_reports">;

export const PHOTO_BUCKET = "session-photos";
export const PHOTO_MAX_BYTES = 10 * 1024 * 1024;

export const reportQueryOptions = (sessionId: string) =>
  queryOptions({
    queryKey: ["sessions", "report", sessionId],
    queryFn: async (): Promise<SessionReport | null> => {
      const { data, error } = await supabase
        .from("session_reports")
        .select("*")
        .eq("session_id", sessionId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

/**
 * Enregistre (ou remplace) la fiche d'une session. La photo part d'abord dans l'espace privé
 * `session-photos` ; `photo_url` garde son emplacement, pas une adresse publique.
 */
export async function saveReport(input: {
  userId: string;
  sessionId: string;
  values: ReportValues;
  photo: File | null;
  existingPhotoPath: string | null;
}): Promise<SessionReport> {
  let photoUrl = input.existingPhotoPath;
  if (input.photo) {
    const path = photoPath(input.userId, input.sessionId, input.photo.type);
    const upload = await supabase.storage
      .from(PHOTO_BUCKET)
      .upload(path, input.photo, { upsert: true, contentType: input.photo.type });
    if (upload.error) throw upload.error;
    photoUrl = path;
  }

  const comment = input.values.comment.trim();
  const { data, error } = await supabase
    .from("session_reports")
    .upsert(
      {
        session_id: input.sessionId,
        products: input.values.products,
        pollution: input.values.pollution,
        swimmers_level: input.values.swimmers_level,
        water_users_level: input.values.water_users_level,
        boats_fishing_level: input.values.boats_fishing_level,
        boats_leisure_level: input.values.boats_leisure_level,
        boats_sail_level: input.values.boats_sail_level,
        photo_url: photoUrl,
        comment: comment === "" ? null : comment,
      },
      { onConflict: "session_id" },
    )
    .select("*")
    .single();
  if (error) throw error;
  return data;
}

export interface FollowUpSession {
  id: string;
  spotName: string;
  startedAt: string;
  endedAt: string | null;
  hasReport: boolean;
  hasSymptoms: boolean;
}

const hasRelated = (value: unknown): boolean =>
  Array.isArray(value) ? value.length > 0 : value !== null && value !== undefined;

/** Dernières sessions terminées, avec ce qu'il reste à remplir pour chacune. */
export const followUpsQueryOptions = (userId: string) =>
  queryOptions({
    queryKey: ["sessions", "follow-ups", userId],
    queryFn: async (): Promise<FollowUpSession[]> => {
      const { data, error } = await supabase
        .from("sessions")
        .select("id, city, started_at, ended_at, spots(name), session_reports(id), session_symptoms(id)")
        .eq("user_id", userId)
        .eq("status", "completed")
        .order("ended_at", { ascending: false })
        .limit(20);
      if (error) throw error;
      return data.map((row) => ({
        id: row.id,
        spotName: row.spots?.name ?? row.city ?? "Spot inconnu",
        startedAt: row.started_at,
        endedAt: row.ended_at,
        hasReport: hasRelated(row.session_reports),
        hasSymptoms: hasRelated(row.session_symptoms),
      }));
    },
  });

export async function saveSymptoms(sessionId: string, symptoms: string[]): Promise<void> {
  const { error } = await supabase
    .from("session_symptoms")
    .insert({ session_id: sessionId, symptoms });
  if (error) throw error;
}
