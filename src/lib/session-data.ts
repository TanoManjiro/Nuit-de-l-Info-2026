import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { durationMinutes } from "@/lib/session";

export type Session = Tables<"sessions">;
export type SessionWithSpot = Session & { spots: { name: string; city: string } | null };

const WITH_SPOT = "*, spots(name, city)";

/** La session en cours du surfeur (une seule possible), ou null. */
export const activeSessionQueryOptions = (userId: string) =>
  queryOptions({
    queryKey: ["sessions", "active", userId],
    queryFn: async (): Promise<SessionWithSpot | null> => {
      const { data, error } = await supabase
        .from("sessions")
        .select(WITH_SPOT)
        .eq("user_id", userId)
        .eq("status", "in_progress")
        .order("started_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

export const sessionQueryOptions = (sessionId: string) =>
  queryOptions({
    queryKey: ["sessions", "detail", sessionId],
    queryFn: async (): Promise<SessionWithSpot | null> => {
      const { data, error } = await supabase
        .from("sessions")
        .select(WITH_SPOT)
        .eq("id", sessionId)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

interface SpotRef {
  id: string;
  city: string;
}

/** Start : date, heure, ville et spot sont remplis automatiquement. */
export async function startSession(spot: SpotRef): Promise<SessionWithSpot> {
  const { data, error } = await supabase
    .from("sessions")
    .insert({
      spot_id: spot.id,
      city: spot.city,
      status: "in_progress",
      started_at: new Date().toISOString(),
    })
    .select(WITH_SPOT)
    .single();
  if (error) throw error;
  return data;
}

/** Stop : heure de fin et durée calculées, la session passe à « terminée ». */
export async function stopSession(session: Pick<Session, "id" | "started_at">): Promise<Session> {
  const endedAt = new Date();
  const { data, error } = await supabase
    .from("sessions")
    .update({
      ended_at: endedAt.toISOString(),
      duration_minutes: durationMinutes(session.started_at, endedAt),
      status: "completed",
    })
    .eq("id", session.id)
    .eq("status", "in_progress")
    .select("*")
    .single();
  if (error) throw error;
  return data;
}

/** Session oubliée : début et fin saisis à la main, enregistrée directement comme terminée. */
export async function createPastSession(spot: SpotRef, start: Date, end: Date): Promise<Session> {
  const { data, error } = await supabase
    .from("sessions")
    .insert({
      spot_id: spot.id,
      city: spot.city,
      status: "completed",
      started_at: start.toISOString(),
      ended_at: end.toISOString(),
      duration_minutes: durationMinutes(start, end),
    })
    .select("*")
    .single();
  if (error) throw error;
  return data;
}
