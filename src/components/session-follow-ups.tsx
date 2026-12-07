import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ClipboardList } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { useBadgeCheck } from "@/components/badge-celebration";
import { ChoiceChips } from "@/components/choice-chips";
import { Button } from "@/components/ui/button";
import {
  isSymptomPromptDue,
  NO_SYMPTOM,
  SYMPTOMS,
  toggleChoice,
  validateSymptoms,
} from "@/lib/report";
import { followUpsQueryOptions, saveSymptoms, type FollowUpSession } from "@/lib/report-data";

const sessionDate = (iso: string) =>
  new Date(iso).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });

/** Ce qu'il reste à remplir : symptômes (72 h après la session) et questionnaires passés. */
export function SessionFollowUps({ userId }: { userId: string }) {
  const { data } = useQuery(followUpsQueryOptions(userId));
  const [now, setNow] = useState(() => Date.now());

  // Fait disparaître la carte symptômes quand les 72 h sont écoulées, sans recharger l'écran.
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  if (!data) return null;
  const symptomSessions = data.filter((s) => isSymptomPromptDue(s.endedAt, now, s.hasSymptoms));
  const pendingReports = data.filter((s) => !s.hasReport).slice(0, 3);
  if (symptomSessions.length === 0 && pendingReports.length === 0) return null;

  return (
    <div className="mt-10 space-y-4 text-left">
      {symptomSessions.map((session) => (
        <SymptomCard key={session.id} session={session} userId={userId} />
      ))}

      {pendingReports.length > 0 ? (
        <section
          aria-labelledby="pending-reports-title"
          className="rounded-3xl border-2 border-border bg-card p-5"
        >
          <h2 id="pending-reports-title" className="font-display text-2xl font-extrabold">
            Questionnaire à compléter
          </h2>
          <ul className="mt-3 space-y-3">
            {pendingReports.map((session) => (
              <li key={session.id}>
                <Link
                  to="/session/$sessionId/questionnaire"
                  params={{ sessionId: session.id }}
                  className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-2xl bg-secondary px-4 py-3 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
                >
                  <ClipboardList className="size-7 text-primary" aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block truncate text-lg font-extrabold">
                      {session.spotName}
                    </span>
                    <span className="block text-base text-muted-foreground first-letter:uppercase">
                      {sessionDate(session.startedAt)}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function SymptomCard({ session, userId }: { session: FollowUpSession; userId: string }) {
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<string[]>([]);
  const titleId = `symptoms-${session.id}`;

  const checkBadges = useBadgeCheck();
  const save = useMutation({
    mutationFn: () => saveSymptoms(session.id, selected),
    onSuccess: async () => {
      void checkBadges();
      await queryClient.invalidateQueries({ queryKey: followUpsQueryOptions(userId).queryKey });
      toast.success("Merci, c'est noté.");
    },
    onError: () => {
      toast.error("L'enregistrement a échoué. Réessaie.");
    },
  });

  return (
    <section aria-labelledby={titleId} className="rounded-3xl border-2 border-primary bg-card p-5">
      <h2 id={titleId} className="font-display text-2xl leading-tight font-extrabold text-balance">
        Comment tu te sens depuis ta session ?
      </h2>
      <p className="mt-1 text-base text-muted-foreground">
        {session.spotName} · {sessionDate(session.startedAt)}
      </p>
      <div className="mt-4">
        <ChoiceChips
          label="Symptômes depuis la session"
          choices={SYMPTOMS}
          selected={selected}
          onToggle={(value) => setSelected((current) => toggleChoice(current, value, NO_SYMPTOM))}
        />
      </div>
      <Button
        size="xl"
        className="mt-4"
        disabled={validateSymptoms(selected).length > 0 || save.isPending}
        onClick={() => save.mutate()}
      >
        {save.isPending ? "Envoi…" : "Envoyer"}
      </Button>
    </section>
  );
}
