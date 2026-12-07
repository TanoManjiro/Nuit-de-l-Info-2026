import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { BrandMark } from "@/components/brand-mark";
import { WaveDivider } from "@/components/wave-divider";
import { LegalLinks } from "@/components/legal-links";

export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col bg-background">
      <header className="bg-ocean relative px-5 pt-8 pb-14 text-primary-foreground">
        <Link to="/" className="inline-flex items-center gap-3" aria-label="Écume, accueil">
          <BrandMark onDark className="size-10" />
          <span className="font-display text-2xl font-bold">Écume</span>
        </Link>
        <h1 className="mt-8 font-display text-4xl leading-tight font-extrabold">{title}</h1>
        <p className="mt-2 text-lg text-primary-foreground/90">{subtitle}</p>
        <WaveDivider />
      </header>
      <main className="flex-1 px-5 pt-6 pb-10">{children}</main>
      <LegalLinks className="px-5 pb-8" />
    </div>
  );
}

export const fieldInputClass =
  "h-14 rounded-2xl border-2 border-input bg-card px-4 text-lg md:text-lg focus-visible:border-ring focus-visible:ring-2";
export const fieldLabelClass = "text-base font-bold text-foreground";
