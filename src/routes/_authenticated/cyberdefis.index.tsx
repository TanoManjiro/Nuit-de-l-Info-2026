import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  Copy,
  FileSearch,
  KeyRound,
  RotateCcw,
  Terminal,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";

import { fieldInputClass, fieldLabelClass } from "@/components/auth-shell";
import { Door3D } from "@/components/cyber-door";
import { CyberScreen, useCyberProgress } from "@/components/cyber-shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  DOOR_GOOD_CELL,
  ENIGME_1_CIPHER,
  ENIGME_STEPS,
  KONAMI_LENGTH,
  arrowFromKey,
  checkEnigme1,
  checkEnigme2,
  doorVerdict,
  isThreeDigitCode,
  pushArrow,
  revealEnigme2,
  solvedCount,
  type Arrow,
} from "@/lib/cyber";

const DESCRIPTION =
  "Cyber Escape Challenge : trois énigmes pour retrouver l'URL cachée et débloquer le badge.";

export const Route = createFileRoute("/_authenticated/cyberdefis/")({
  head: () => ({
    meta: [
      { title: "CyberDéfis — Écume" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "CyberDéfis — Écume" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: CyberDefisPage,
});

function CyberDefisPage() {
  const { user } = Route.useRouteContext();
  const { progress, markSolved, reset } = useCyberProgress(user.id);
  const done = solvedCount(progress);
  const total = ENIGME_STEPS.length;
  const solve1 = useCallback(() => markSolved("enigme1"), [markSolved]);
  const solve2 = useCallback(() => markSolved("enigme2"), [markSolved]);
  const solve3 = useCallback(() => markSolved("enigme3"), [markSolved]);

  return (
    <CyberScreen>
      <p className="flex items-center gap-2 font-mono text-sm font-bold tracking-widest text-primary uppercase">
        <Terminal className="size-4" aria-hidden="true" />
        Cyber Escape Challenge
      </p>
      <h1 className="mt-1 font-display text-4xl leading-tight font-extrabold">CyberDéfis</h1>
      <p className="mt-2 text-lg text-muted-foreground text-balance">
        Un pirate a planqué l'accès aux relevés de pollution de la côte derrière trois verrous.
        Résous les énigmes, reconstitue l'URL secrète et décroche le badge.
      </p>

      <div className="mt-5 rounded-3xl border-2 border-border bg-card p-4">
        <div className="flex items-baseline justify-between">
          <p className="text-base font-bold">Progression</p>
          <p className="font-display text-2xl font-extrabold tabular-nums">
            {done}/{total}
          </p>
        </div>
        <div className="mt-2 h-3 rounded-full bg-border" role="presentation">
          <div
            className="h-3 rounded-full bg-primary transition-[width] duration-500"
            style={{ width: `${(done / total) * 100}%` }}
          />
        </div>
      </div>

      <ol className="mt-6 space-y-5">
        <Enigme1 solved={progress.enigme1} onSolved={solve1} />
        <Enigme2 solved={progress.enigme2} onSolved={solve2} />
        <Enigme3 solved={progress.enigme3} onSolved={solve3} />
      </ol>

      <div className="mt-6 rounded-3xl bg-foreground p-6 text-center text-background">
        <FileSearch className="mx-auto size-10 text-buoy" aria-hidden="true" />
        <p className="mt-3 font-display text-2xl leading-tight font-extrabold text-balance">
          A vous de retrouver les documents !
        </p>
      </div>

      {done > 0 ? (
        <Button variant="ghost" className="mt-6 w-full text-base" onClick={reset}>
          <RotateCcw aria-hidden="true" />
          Recommencer la mission
        </Button>
      ) : null}
    </CyberScreen>
  );
}

function StepCard({
  index,
  title,
  solved,
  children,
}: {
  index: number;
  title: string;
  solved: boolean;
  children: ReactNode;
}) {
  return (
    <li
      className={`rounded-3xl border-2 bg-card p-4 ${solved ? "border-primary" : "border-border"}`}
    >
      <div className="flex items-center gap-3">
        <span
          className={`flex size-10 shrink-0 items-center justify-center rounded-full font-display text-lg font-extrabold ${
            solved ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
          }`}
        >
          {solved ? <Check className="size-5" aria-label="Résolue" /> : index}
        </span>
        <h2 className="font-display text-2xl leading-tight font-extrabold">{title}</h2>
      </div>
      <div className="mt-3">{children}</div>
    </li>
  );
}

function Feedback({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <p
      role="status"
      className={`mt-3 rounded-2xl px-4 py-3 text-base font-bold ${
        ok ? "bg-primary/10 text-primary" : "bg-destructive/10 text-destructive"
      }`}
    >
      {children}
    </p>
  );
}

// ---------- Énigme 1 : César puis hexadécimal ----------

function Enigme1({ solved, onSolved }: { solved: boolean; onSolved: () => void }) {
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState<boolean | null>(null);
  const [copied, setCopied] = useState(false);

  async function copyCipher() {
    try {
      await navigator.clipboard.writeText(ENIGME_1_CIPHER);
      setCopied(true);
      toast.success("Message copié dans le presse-papier");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Copie impossible : sélectionne le texte à la main.");
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const ok = await checkEnigme1(answer);
    setResult(ok);
    if (ok) onSolved();
  }

  return (
    <StepCard index={1} title="Le message brouillé" solved={solved}>
      <p className="text-base text-muted-foreground">
        Ce message a été intercepté. Indice : connaissez vous césar et ASCII ?
      </p>
      <button
        type="button"
        onClick={copyCipher}
        aria-label="Copier le message chiffré"
        className="group relative mt-3 block w-full cursor-copy rounded-2xl bg-foreground p-3 pt-10 text-left focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
      >
        <span className="absolute top-2 right-2 flex items-center gap-1 rounded-full bg-background/15 px-3 py-1 text-xs font-bold text-background transition-colors group-hover:bg-background/25">
          {copied ? (
            <Check className="size-3.5" aria-hidden="true" />
          ) : (
            <Copy className="size-3.5" aria-hidden="true" />
          )}
          {copied ? "Copié" : "Toucher pour copier"}
        </span>
        <span className="block max-h-48 overflow-auto font-mono text-xs leading-relaxed break-all whitespace-pre-wrap text-background">
          {ENIGME_1_CIPHER}
        </span>
      </button>
      <form onSubmit={submit} className="mt-3 space-y-2">
        <Label htmlFor="enigme1" className={fieldLabelClass}>
          Qui suis-je ?
        </Label>
        <Input
          id="enigme1"
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          autoComplete="off"
          autoCapitalize="none"
          className={fieldInputClass}
        />
        <Button type="submit" size="xl" disabled={answer.trim() === ""}>
          Valider
        </Button>
      </form>
      {result === false ? <Feedback ok={false}>Raté, ce n'est pas moi.</Feedback> : null}
      {result === true ? (
        <Feedback ok>Effectivement c'est bien ça, je me demande si ça va après / : </Feedback>
      ) : null}
    </StepCard>
  );
}

// ---------- Énigme 2 : le code à 3 chiffres ----------

function Enigme2({ solved, onSolved }: { solved: boolean; onSolved: () => void }) {
  const [code, setCode] = useState("");
  const [attempts, setAttempts] = useState(0);
  const [result, setResult] = useState<boolean | null>(null);
  const [secret, setSecret] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!isThreeDigitCode(code)) return;
    setAttempts((n) => n + 1);
    const ok = await checkEnigme2(code);
    setResult(ok);
    if (ok) {
      setSecret(await revealEnigme2(code));
      onSolved();
    }
  }

  return (
    <StepCard index={2} title="Le cadenas à 3 chiffres" solved={solved}>
      <p className="text-base text-muted-foreground">
        Le coffre attend un code à 3 chiffres. Tu peux tout essayer… ou chercher le code dans la
        page cachée (le fait de chercher un code sans le savoir s'appelle du Brute Force en
        cybersécurité).
      </p>
      <form onSubmit={submit} className="mt-3 space-y-2">
        <Label htmlFor="enigme2" className={fieldLabelClass}>
          Code
        </Label>
        <Input
          id="enigme2"
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 3))}
          inputMode="numeric"
          autoComplete="off"
          placeholder="000"
          className={`${fieldInputClass} text-center font-mono text-2xl tracking-[0.5em]`}
        />
        <Button type="submit" size="xl" disabled={!isThreeDigitCode(code)}>
          <KeyRound aria-hidden="true" />
          Ouvrir
        </Button>
      </form>
      {attempts > 0 ? (
        <p className="mt-2 text-center text-sm font-bold text-muted-foreground tabular-nums">
          {attempts} essai{attempts > 1 ? "s" : ""}
        </p>
      ) : null}
      {result === false ? <Feedback ok={false}>Le cadenas reste fermé.</Feedback> : null}
      {result === true && secret ? (
        <Feedback ok>
          Le cadenas s'ouvre. Dedans, un papier :{" "}
          <span className="font-mono text-xl">{secret}</span>
        </Feedback>
      ) : null}
    </StepCard>
  );
}

// ---------- Énigme 3 : la porte Konami ----------

const ARROW_ICONS: Record<Arrow, typeof ArrowUp> = {
  up: ArrowUp,
  down: ArrowDown,
  left: ArrowLeft,
  right: ArrowRight,
};
const ARROW_LABELS: Record<Arrow, string> = {
  up: "Haut",
  down: "Bas",
  left: "Gauche",
  right: "Droite",
};

/** Durée pendant laquelle la porte reste entrouverte après une flèche. */
const SWING_MS = 650;

function Enigme3({ solved, onSolved }: { solved: boolean; onSolved: () => void }) {
  const [sequence, setSequence] = useState<Arrow[]>([]);
  const [swing, setSwing] = useState<Arrow | null>(null);
  const timer = useRef<number | null>(null);
  const verdict = doorVerdict(sequence);
  const open = verdict === DOOR_GOOD_CELL;

  useEffect(() => {
    if (open && !solved) onSolved();
  }, [open, solved, onSolved]);

  const press = useCallback((arrow: Arrow) => {
    setSequence((seq) => pushArrow(seq, arrow));
    setSwing(arrow);
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setSwing(null), SWING_MS);
  }, []);

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA"].includes(target.tagName)) return;
      const arrow = arrowFromKey(event.key);
      if (!arrow) return;
      event.preventDefault();
      press(arrow);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [press]);

  function clear() {
    setSequence([]);
    setSwing(null);
  }

  // Bon combo : la porte reste grande ouverte du côté de la dernière flèche.
  const doorSwing = open ? (sequence.at(-1) ?? "right") : swing;

  return (
    <StepCard index={3} title="La porte" solved={solved}>
      <p className="text-base text-muted-foreground">
        Une vieille porte d'arcade. Elle ne connaît que les flèches et indique une case du tableau.
      </p>

      <Door3D swing={doorSwing} behind={verdict} good={verdict ? open : null} />

      <ol aria-label="Séquence saisie" className="mt-4 grid grid-cols-8 gap-1">
        {Array.from({ length: KONAMI_LENGTH }, (_, i) => {
          const arrow = sequence[i];
          const Icon = arrow ? ARROW_ICONS[arrow] : null;
          return (
            <li
              key={i}
              className="flex aspect-square items-center justify-center rounded-xl border-2 border-border bg-muted"
            >
              {arrow && Icon ? <Icon className="size-5" aria-label={ARROW_LABELS[arrow]} /> : null}
            </li>
          );
        })}
      </ol>

      <div className="mx-auto mt-4 grid w-56 grid-cols-3 grid-rows-2 gap-2">
        <span />
        <ArrowButton arrow="up" onPress={press} />
        <span />
        <ArrowButton arrow="left" onPress={press} />
        <ArrowButton arrow="down" onPress={press} />
        <ArrowButton arrow="right" onPress={press} />
      </div>
      <p className="mt-2 text-center text-sm text-muted-foreground">
        Sur ordinateur, les flèches du clavier marchent aussi.
      </p>

      {verdict ? (
        <Feedback ok={open}>
          La porte affiche : <span className="font-mono text-xl">{verdict}</span>
          {open ? " — va voir cette case du tableau." : ""}
        </Feedback>
      ) : null}
      {sequence.length > 0 ? (
        <Button variant="outline" size="xl" className="mt-3" onClick={clear}>
          <RotateCcw aria-hidden="true" />
          Effacer
        </Button>
      ) : null}
    </StepCard>
  );
}

function ArrowButton({ arrow, onPress }: { arrow: Arrow; onPress: (arrow: Arrow) => void }) {
  const Icon = ARROW_ICONS[arrow];
  return (
    <Button
      type="button"
      variant="secondary"
      className="h-16 rounded-2xl [&_svg]:size-7"
      aria-label={ARROW_LABELS[arrow]}
      onClick={() => onPress(arrow)}
    >
      <Icon aria-hidden="true" />
    </Button>
  );
}
