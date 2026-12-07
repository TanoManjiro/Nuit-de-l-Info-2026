import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  CircleCheck,
  CircleDashed,
  Fish,
  Gamepad2,
  Languages,
  MoonStar,
  Play,
  RotateCcw,
  Smartphone,
  Square,
  Sun,
  TrainFront,
  Waves,
  Wifi,
  WifiOff,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { useCrossing } from "@/components/crossing-provider";
import { Button } from "@/components/ui/button";
import { CROSSING_DEMO, CROSSING_EVENTS, type CrossingEvent } from "@/lib/crossing";

const DESCRIPTION =
  "Mode Traversée sous la Manche : remous, tunnel, contrôle britannique, retour en France et pause en famille.";

export const Route = createFileRoute("/_authenticated/evenement/")({
  head: () => ({
    meta: [
      { title: "Évènement — Écume" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Évènement — Écume" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: EventPage,
});

const EVENT_ICONS: Record<CrossingEvent, { icon: LucideIcon; emoji: string }> = {
  remous: { icon: Waves, emoji: "🌊" },
  tunnel: { icon: MoonStar, emoji: "🚇" },
  "aquatic-world": { icon: Fish, emoji: "🐠" },
  "uk-control": { icon: Languages, emoji: "🇬🇧" },
  "france-return": { icon: Sun, emoji: "🇫🇷" },
  "family-break": { icon: Gamepad2, emoji: "👨‍👩‍👧" },
};

function EventPage() {
  const crossing = useCrossing();
  const { t, trigger, remous } = crossing;
  const navigate = useNavigate();
  const [demoStep, setDemoStep] = useState<number | null>(null);
  const demoTimer = useRef(0);

  const run = (event: CrossingEvent) => {
    trigger(event);
    if (event === "family-break") void navigate({ to: "/evenement/memory" });
  };

  // Démo : la traversée complète s'enchaîne toute seule, pour le jury ou la famille.
  const playStep = (index: number) => {
    const step = CROSSING_DEMO[index];
    if (!step) {
      setDemoStep(null);
      return;
    }
    setDemoStep(index);
    run(step.event);
    if (step.waitMs > 0)
      demoTimer.current = window.setTimeout(() => playStep(index + 1), step.waitMs);
    else setDemoStep(null);
  };
  const stopDemo = () => {
    window.clearTimeout(demoTimer.current);
    setDemoStep(null);
  };
  useEffect(() => () => window.clearTimeout(demoTimer.current), []);

  return (
    <div className="px-5 pt-8">
      <p className="text-sm font-bold tracking-widest text-primary uppercase">
        {t("eventPage.kicker")}
      </p>
      <h1 className="mt-1 font-display text-4xl leading-tight font-extrabold">
        {t("eventPage.title")}
      </h1>
      <p className="mt-2 text-lg text-balance text-muted-foreground">{t("eventPage.intro")}</p>

      <StatusCard />

      {demoStep === null ? (
        <Button variant="buoy" size="xl" className="mt-5" onClick={() => playStep(0)}>
          <Play aria-hidden="true" />
          {t("eventPage.demo")}
        </Button>
      ) : (
        <div className="mt-5 rounded-3xl border-2 border-buoy bg-card p-4" role="status">
          <p className="text-lg font-bold">
            {t("eventPage.demoRunning", { step: demoStep + 1, total: CROSSING_DEMO.length })}
          </p>
          <div className="mt-3 h-3 overflow-hidden rounded-full bg-secondary">
            <div
              className="h-full rounded-full bg-buoy transition-all duration-500"
              style={{ width: `${((demoStep + 1) / CROSSING_DEMO.length) * 100}%` }}
            />
          </div>
          <Button variant="outline" size="xl" className="mt-3" onClick={stopDemo}>
            <Square aria-hidden="true" />
            {t("eventPage.demoStop")}
          </Button>
        </div>
      )}

      <h2 className="mt-8 font-display text-2xl font-extrabold">{t("eventPage.timeline")}</h2>
      <ol className="relative mt-4 space-y-4 before:absolute before:top-4 before:bottom-4 before:left-7 before:w-1 before:rounded-full before:bg-border">
        {CROSSING_EVENTS.map((event, index) => {
          const { icon: Icon, emoji } = EVENT_ICONS[event];
          const active = demoStep !== null && CROSSING_DEMO[demoStep]?.event === event;
          return (
            <li key={event} className="relative flex gap-3">
              <span
                className={`relative z-10 flex size-14 shrink-0 items-center justify-center rounded-full border-4 border-background text-2xl transition-colors ${
                  active ? "bg-buoy" : "bg-secondary"
                }`}
                aria-hidden="true"
              >
                <span
                  className={
                    event === "remous"
                      ? `inline-block rock ${remous ? "rock-fast" : ""}`
                      : undefined
                  }
                >
                  {emoji}
                </span>
              </span>
              <div
                className={`min-w-0 flex-1 rounded-3xl border-2 bg-card p-4 transition-colors ${
                  active ? "border-buoy" : "border-border"
                }`}
              >
                <p className="text-sm font-bold text-muted-foreground">
                  {t("eventPage.step", { n: index + 1, total: CROSSING_EVENTS.length })}
                </p>
                <h3 className="font-display text-2xl leading-tight font-extrabold">
                  {t(`event.${event}.title`)}
                </h3>
                <p className="mt-1 text-base text-muted-foreground">{t(`event.${event}.desc`)}</p>
                {event === "remous" ? <RemousStrip active={remous} /> : null}
                <Button
                  size="lg"
                  variant={event === "family-break" ? "buoy" : "default"}
                  className="mt-3 h-12 w-full rounded-2xl text-base font-bold"
                  onClick={() => run(event)}
                  disabled={demoStep !== null}
                >
                  <Icon aria-hidden="true" />
                  {event === "family-break" ? t("event.play") : t("event.trigger")}
                </Button>
              </div>
            </li>
          );
        })}
      </ol>

      <ShakeCard />

      <Button variant="outline" size="xl" className="mt-6" onClick={crossing.reset}>
        <RotateCcw aria-hidden="true" />
        {t("eventPage.reset")}
      </Button>
    </div>
  );
}

function StatusCard() {
  const { t, online, tunnel, aquatic, lang, offlineReady } = useCrossing();
  return (
    <section
      aria-labelledby="status-title"
      className="mt-6 rounded-3xl border-2 border-border bg-card p-4"
    >
      <h2 id="status-title" className="flex items-center gap-2 text-base font-bold">
        <TrainFront className="size-5 text-primary" aria-hidden="true" />
        {t("eventPage.statusTitle")}
      </h2>
      <dl className="mt-3 grid grid-cols-2 gap-2">
        <StatusItem
          label={t("eventPage.network")}
          tone={online ? "ok" : "alert"}
          icon={online ? Wifi : WifiOff}
        >
          {online ? t("eventPage.online") : t("eventPage.offline")}
        </StatusItem>
        <StatusItem
          label={t("eventPage.theme")}
          tone="neutral"
          icon={aquatic ? Fish : tunnel ? MoonStar : Sun}
        >
          {aquatic ? t("status.aquatic") : tunnel ? t("eventPage.dark") : t("eventPage.light")}
        </StatusItem>
        <StatusItem label={t("eventPage.lang")} tone="neutral" icon={Languages}>
          {lang === "fr" ? "🇫🇷 Français" : "🇬🇧 English"}
        </StatusItem>
        <StatusItem
          label={t("eventPage.offlineReady")}
          tone={offlineReady ? "ok" : "neutral"}
          icon={offlineReady ? CircleCheck : CircleDashed}
        >
          {offlineReady ? t("eventPage.offlineReadyYes") : t("eventPage.offlineReadyNo")}
        </StatusItem>
      </dl>
    </section>
  );
}

function StatusItem({
  label,
  tone,
  icon: Icon,
  children,
}: {
  label: string;
  tone: "ok" | "alert" | "neutral";
  icon: LucideIcon;
  children: ReactNode;
}) {
  const toneClass =
    tone === "ok" ? "text-pollution-low" : tone === "alert" ? "text-destructive" : "text-primary";
  return (
    <div className="rounded-2xl bg-secondary px-3 py-2.5">
      <dt className="text-sm font-bold text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 flex items-center gap-1.5 text-base leading-tight font-bold">
        <Icon className={`size-5 shrink-0 ${toneClass}`} aria-hidden="true" />
        {children}
      </dd>
    </div>
  );
}

function ShakeCard() {
  const { t, shake, enableShake, foam } = useCrossing();
  return (
    <section className="mt-8 rounded-3xl border-2 border-border bg-card p-4">
      <h2 className="flex items-center gap-2 font-display text-2xl font-extrabold">
        <Smartphone className="size-6 text-primary" aria-hidden="true" />
        {t("eventPage.shakeTitle")}
      </h2>
      <p className="mt-1 text-base text-muted-foreground">{t("eventPage.shakeDesc")}</p>
      {shake === "unsupported" ? (
        <p className="mt-2 text-sm font-semibold text-muted-foreground">
          {t("eventPage.shakeUnavailable")}
        </p>
      ) : null}
      <div className="mt-3 grid gap-2">
        {shake === "needs-permission" ? (
          <Button size="xl" onClick={() => void enableShake()}>
            <Smartphone aria-hidden="true" />
            {t("eventPage.shakeEnable")}
          </Button>
        ) : null}
        {shake === "on" ? (
          <p className="flex items-center gap-2 text-base font-bold text-pollution-low">
            <CircleCheck className="size-5" aria-hidden="true" />
            {t("eventPage.shakeOn")}
          </p>
        ) : null}
        <Button variant="outline" size="xl" onClick={foam}>
          🫧 {t("eventPage.shakeTest")}
        </Button>
      </div>
    </section>
  );
}

/** Petite houle animée dans la carte Remous : elle s'agite quand l'évènement est déclenché. */
function RemousStrip({ active }: { active: boolean }) {
  return (
    <div aria-hidden="true" className="mt-3 h-10 overflow-hidden rounded-2xl bg-secondary">
      <svg
        viewBox="0 0 400 40"
        preserveAspectRatio="none"
        className={`remous-strip h-full w-[200%] ${active ? "remous-strip-fast" : ""}`}
      >
        <path
          d="M0 22Q25 8 50 22T100 22T150 22T200 22T250 22T300 22T350 22T400 22V40H0Z"
          fill="color-mix(in oklab, var(--primary) 45%, transparent)"
        />
        <path
          d="M0 28Q25 16 50 28T100 28T150 28T200 28T250 28T300 28T350 28T400 28V40H0Z"
          fill="var(--primary)"
        />
      </svg>
    </div>
  );
}
