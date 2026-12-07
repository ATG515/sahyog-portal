import { StatusBadge, type Tone } from "@/components/ui/badges";
import type { HostelPSState, PublicPSStatus } from "@/lib/api";
import { fmtDay } from "@/lib/format";

export function PublicStatusBadge({ status }: { status: PublicPSStatus }) {
  if (status.kind === "open") return <StatusBadge tone="info">Open</StatusBadge>;
  if (status.kind === "coming_soon") return <StatusBadge tone="info">{opensLabel(status.opensAt)}</StatusBadge>;
  return <StatusBadge tone="neutral">Closed</StatusBadge>;
}

const HOSTEL: Record<HostelPSState["kind"], { tone: Tone; label: string }> = {
  coming_soon: { tone: "info", label: "Coming soon" },
  not_registered: { tone: "neutral", label: "Not registered" },
  registered: { tone: "success", label: "Registered" },
  draft: { tone: "neutral", label: "Draft" },
  submitted: { tone: "success", label: "Submitted" },
  missed: { tone: "error", label: "Missed" },
  closed: { tone: "neutral", label: "Closed" },
};

export function HostelStatusBadge({ state }: { state: HostelPSState }) {
  const s = HOSTEL[state.kind];
  const late = state.kind === "submitted" && state.late;
  return <StatusBadge tone={late ? "warning" : s.tone}>{late ? "Submitted late" : s.label}</StatusBadge>;
}

export function opensLabel(iso: string) {
  return `Opens ${fmtDay(iso)}`;
}
