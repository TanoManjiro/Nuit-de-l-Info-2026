import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, RotateCcw, Star, Trophy, WifiOff } from "lucide-react";
import { useEffect, useState } from "react";

import { useCrossing } from "@/components/crossing-provider";
import { Button } from "@/components/ui/button";
import {
  bestMoves,
  familyPairs,
  flipCard,
  formatDuration,
  hasMismatch,
  hideMismatch,
  isFaceUp,
  isWon,
  memoryStars,
  MEMORY_PAIR_COUNT,
  newMemoryGame,
  parseBestMoves,
  type MemoryCard,
  type MemoryFamily,
  type MemoryPair,
  type MemoryState,
} from "@/lib/memory";

const DESCRIPTION = "Memory bilingue de 16 cartes à jouer en famille, même sans réseau.";
const BEST_KEY = "ecume-memory-best";
const MISMATCH_DELAY_MS = 900;

export const Route = createFileRoute("/_authenticated/evenement/memory")({
  head: () => ({
    meta: [
      { title: "Memory — Écume" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Memory — Écume" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MemoryPage,
});

const FAMILY_EMOJI: Record<MemoryFamily, string> = { animals: "🐙", sports: "🏄" };

function readBest(): number | null {
  try {
    return parseBestMoves(window.localStorage.getItem(BEST_KEY));
  } catch {
    return null;
  }
}

function MemoryPage() {
  const { t } = useCrossing();
  const [game, setGame] = useState<MemoryState>(() => newMemoryGame(Date.now()));
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [finishedIn, setFinishedIn] = useState<number | null>(null);
  const [best, setBest] = useState<number | null>(null);
  const [newRecord, setNewRecord] = useState(false);
  const won = isWon(game);
  const pairsById = new Map(familyPairs(game.family).map((pair) => [pair.id, pair]));

  useEffect(() => setBest(readBest()), []);

  // Deux cartes différentes : on les laisse voir un instant, puis on les recache.
  useEffect(() => {
    if (!hasMismatch(game)) return;
    const timer = window.setTimeout(() => setGame(hideMismatch), MISMATCH_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [game]);

  // Chrono : démarre à la première carte, s'arrête à la victoire.
  useEffect(() => {
    if (startedAt === null || won) return;
    const timer = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(timer);
  }, [startedAt, won]);

  useEffect(() => {
    if (!won || startedAt === null || finishedIn !== null) return;
    setFinishedIn((Date.now() - startedAt) / 1000);
    const previous = readBest();
    const next = bestMoves(previous, game.moves);
    setNewRecord(previous === null || next < previous);
    setBest(next);
    try {
      window.localStorage.setItem(BEST_KEY, String(next));
    } catch {
      // Record non gardé : la partie reste valable.
    }
  }, [won, startedAt, finishedIn, game.moves]);

  const onFlip = (index: number) => {
    if (startedAt === null) {
      setStartedAt(Date.now());
      setNow(Date.now());
    }
    setGame((current) => flipCard(current, index));
  };

  const restart = () => {
    setGame(newMemoryGame(Date.now()));
    setStartedAt(null);
    setFinishedIn(null);
    setNewRecord(false);
  };

  const elapsed = finishedIn ?? (startedAt === null ? 0 : (now - startedAt) / 1000);
  const stars = memoryStars(game.moves);

  return (
    <div className="px-5 pt-8">
      <Link
        to="/evenement"
        className="inline-flex items-center gap-1.5 rounded-full text-base font-bold text-primary focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden"
      >
        <ArrowLeft className="size-5" aria-hidden="true" />
        {t("memory.back")}
      </Link>
      <p className="mt-4 text-sm font-bold tracking-widest text-primary uppercase">
        {t("memory.kicker")}
      </p>
      <h1 className="mt-1 font-display text-4xl leading-tight font-extrabold">
        {t("memory.title")}
      </h1>
      <p className="mt-1 text-lg text-muted-foreground">{t("memory.intro")}</p>
      <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-sm font-bold">
        <WifiOff className="size-4 text-primary" aria-hidden="true" />
        {t("memory.offline")}
      </p>

      <p
        key={game.family + game.deck[0]?.key}
        className="mt-4 flex items-center gap-2 rounded-2xl border-2 border-primary bg-card px-4 py-3 text-lg font-bold animate-in fade-in zoom-in-95"
        role="status"
      >
        <span className="text-2xl" aria-hidden="true">
          {FAMILY_EMOJI[game.family]}
        </span>
        <span className="text-sm text-muted-foreground">{t("memory.family")} :</span>
        {t(`memory.family.${game.family}`)}
      </p>

      <dl className="mt-4 grid grid-cols-4 gap-2 text-center">
        <Stat label={t("memory.moves")} value={String(game.moves)} />
        <Stat label={t("memory.pairs")} value={`${game.matched.length}/${MEMORY_PAIR_COUNT}`} />
        <Stat label={t("memory.time")} value={formatDuration(elapsed)} />
        <Stat label={t("memory.best")} value={best === null ? "–" : String(best)} />
      </dl>

      {won ? (
        <div
          role="status"
          className="mt-5 rounded-3xl border-2 border-buoy bg-card p-5 text-center"
        >
          <Trophy className="mx-auto size-10 text-buoy" aria-hidden="true" />
          <p className="mt-2 font-display text-2xl leading-tight font-extrabold">
            {t("memory.won")}
          </p>
          <p className="mt-1 flex justify-center gap-1" aria-label={`${stars}/3`}>
            {[1, 2, 3].map((n) => (
              <Star
                key={n}
                className={`size-8 ${n <= stars ? "fill-buoy text-buoy" : "text-border"}`}
                aria-hidden="true"
              />
            ))}
          </p>
          <p className="mt-1 text-lg">
            {t("memory.wonDetail", { moves: game.moves, time: formatDuration(elapsed) })}
          </p>
          {newRecord ? (
            <p className="mt-1 text-lg font-bold text-buoy">{t("memory.newBest")}</p>
          ) : null}
        </div>
      ) : null}

      <ul className="mt-5 grid grid-cols-4 gap-2" aria-label={t("memory.title")}>
        {game.deck.map((card, index) => (
          <li key={card.key}>
            <MemoryTile
              card={card}
              pair={pairsById.get(card.pairId)!}
              index={index}
              faceUp={isFaceUp(game, index)}
              matched={game.matched.includes(card.pairId)}
              onFlip={onFlip}
            />
          </li>
        ))}
      </ul>

      <Button size="xl" variant={won ? "buoy" : "outline"} className="mt-6" onClick={restart}>
        <RotateCcw aria-hidden="true" />
        {t("memory.restart")}
      </Button>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-secondary px-1 py-2">
      <dt className="truncate text-xs font-bold text-muted-foreground">{label}</dt>
      <dd className="font-display text-2xl leading-tight font-extrabold tabular-nums">{value}</dd>
    </div>
  );
}

function MemoryTile({
  card,
  pair,
  index,
  faceUp,
  matched,
  onFlip,
}: {
  card: MemoryCard;
  pair: MemoryPair;
  index: number;
  faceUp: boolean;
  matched: boolean;
  onFlip: (index: number) => void;
}) {
  const { t } = useCrossing();
  const word = card.side === "fr" ? pair.fr : pair.en;
  const flag = card.side === "fr" ? "🇫🇷" : "🇬🇧";
  const label = faceUp
    ? `${t("memory.card", { n: index + 1 })} : ${word}`
    : `${t("memory.card", { n: index + 1 })}, ${t("memory.hidden")}`;

  return (
    <button
      type="button"
      data-face={faceUp ? "up" : "down"}
      aria-label={label}
      aria-pressed={faceUp}
      disabled={matched}
      onClick={() => onFlip(index)}
      className="memory-card block aspect-[3/4] w-full cursor-pointer rounded-2xl focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden disabled:cursor-default"
    >
      <span className="memory-card-inner block">
        <span className="memory-card-face bg-ocean flex items-center justify-center rounded-2xl border-2 border-card text-3xl shadow-md">
          <span aria-hidden="true">🫧</span>
        </span>
        <span
          className={`memory-card-face memory-card-front flex flex-col items-center justify-center gap-0.5 rounded-2xl border-2 p-1 shadow-md ${
            matched ? "border-pollution-low bg-secondary" : "border-primary bg-card"
          }`}
        >
          <span className="text-3xl leading-none" aria-hidden="true">
            {pair.emoji}
          </span>
          <span className="max-w-full text-[clamp(0.6rem,2.8vw,0.85rem)] leading-tight font-bold [overflow-wrap:anywhere]">
            {word}
          </span>
          <span className="text-xs leading-none" aria-hidden="true">
            {flag}
          </span>
        </span>
      </span>
    </button>
  );
}
