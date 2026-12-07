import { createFileRoute, Link } from "@tanstack/react-router";
import { ExternalLink } from "lucide-react";

import { CyberScreen } from "@/components/cyber-shared";
import { CYBER_TABLE, type CyberCell } from "@/lib/cyber";

export const Route = createFileRoute("/_authenticated/cyberdefis/planche/")({
  head: () => ({
    meta: [{ title: "planche — Écume" }, { name: "robots", content: "noindex" }],
  }),
  component: PlanchePage,
});

// Taille de texte qui suit la largeur de l'écran : un mot tient sur une ligne, même sur téléphone.
const cellClass =
  "flex min-h-16 min-w-0 items-center justify-center gap-0.5 rounded-xl border-2 border-border bg-card px-1 py-2 text-center text-[clamp(0.6rem,2.7vw,0.95rem)] leading-tight font-bold hyphens-auto [overflow-wrap:anywhere] transition-colors hover:border-primary hover:bg-primary/5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-hidden";

function PlanchePage() {
  return (
    <CyberScreen>
      <p className="font-mono text-sm font-bold tracking-widest text-primary uppercase">
        Page cachée
      </p>
      <h1 className="mt-1 font-display text-4xl leading-tight font-extrabold">planche</h1>
      <p className="mt-2 text-lg text-muted-foreground text-balance">
        Un tableau laissé par le pirate. Certaines cases aident, d'autres non.
      </p>

      <table className="mt-5 w-full table-fixed border-separate border-spacing-1.5">
        <caption className="sr-only">Tableau des indices</caption>
        <tbody>
          {CYBER_TABLE.map((row, r) => (
            <tr key={r}>
              {row.map((cell) => (
                <td key={cell.id} className="p-0 align-middle">
                  <CellLink cell={cell} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      <p className="mt-4 text-center">
        <Link to="/cyberdefis" className="text-base font-bold text-primary underline">
          Revenir à la mission
        </Link>
      </p>
    </CyberScreen>
  );
}

function CellLink({ cell }: { cell: CyberCell }) {
  if (cell.kind === "link" && cell.href) {
    return (
      <a href={cell.href} target="_blank" rel="noopener noreferrer" className={cellClass}>
        {cell.label}
        <ExternalLink className="size-2.5 shrink-0 opacity-50" aria-label="(nouvel onglet)" />
      </a>
    );
  }
  return (
    <Link to="/cyberdefis/planche/$caseId" params={{ caseId: cell.id }} className={cellClass}>
      {cell.label}
    </Link>
  );
}
