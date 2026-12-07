import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import type { PracticeType } from "@/lib/practice";

export type Profile = Tables<"profiles">;
export type Spot = Tables<"spots">;

export const profileQueryOptions = (userId: string) =>
  queryOptions({
    queryKey: ["profile", userId],
    queryFn: async (): Promise<Profile> => {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .maybeSingle();
      if (error) throw error;
      if (data) return data;
      // Filet de sécurité : le profil est normalement créé à l'inscription.
      const created = await supabase.from("profiles").insert({ id: userId }).select("*").single();
      if (created.error) throw created.error;
      return created.data;
    },
  });

export const spotsQueryOptions = () =>
  queryOptions({
    queryKey: ["spots"],
    queryFn: async (): Promise<Spot[]> => {
      const { data, error } = await supabase.from("spots").select("*").order("name");
      if (error) throw error;
      return data;
    },
    staleTime: 5 * 60 * 1000,
  });

export interface ProfileUpdate {
  display_name: string;
  practice_type: PracticeType;
  favorite_spot_id: string | null;
}

export async function updateProfile(userId: string, values: ProfileUpdate): Promise<Profile> {
  const { data, error } = await supabase
    .from("profiles")
    .update(values)
    .eq("id", userId)
    .select("*")
    .single();
  if (error) throw error;
  return data;
}
