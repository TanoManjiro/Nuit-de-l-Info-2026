import {
  ClipboardCheck,
  Clock,
  Eye,
  Flame,
  HeartPulse,
  Medal,
  ShieldCheck,
  Snowflake,
  Waves,
  type LucideIcon,
} from "lucide-react";

import type { BadgeCode } from "@/lib/badges";

const ICONS: Record<BadgeCode, LucideIcon> = {
  first_session: Waves,
  ten_sessions: Medal,
  fifty_hours: Clock,
  winter_rider: Snowflake,
  sentinel: Eye,
  health_reporter: HeartPulse,
  loyal: Flame,
  full_report: ClipboardCheck,
  cyber_escape: ShieldCheck,
};

export function BadgeIcon({ code, className }: { code: BadgeCode; className?: string }) {
  const Icon = ICONS[code];
  return <Icon className={className} strokeWidth={2.25} aria-hidden="true" />;
}
