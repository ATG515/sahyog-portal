"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { use, type ReactNode } from "react";
import { Tag } from "@/components/ui/badges";
import { Button, LinkButton } from "@/components/ui/button";
import { ArrowUpRight } from "@/components/ui/icons";
import { ErrorState, FormError, Skeleton } from "@/components/ui/states";
import { api, type PSDetail } from "@/lib/api";
import { PREP_LABEL, rubricTotal } from "@/lib/domain";
import { fmtBytes, fmtDay, fmtDayRange, fmtDayTime } from "@/lib/format";
import { useProblem } from "@/lib/hooks/queries";
import { useSession } from "@/lib/hooks/session";
import { download, makePdf } from "@/lib/pdf";
import type { Resource } from "@/lib/types";
import { HostelStatusBadge, PublicStatusBadge } from "./ps-status";
import { Lines } from "@/components/motion/lines";

/** Title with its last two words in italic, as the designs set it. */
function splitTitle(title: string): ReactNode {
  const words = title.split(" ");
  if (words.length < 4) return title;
  return [words.slice(0, -2).join(" ") + " ", <em key="em">{words.slice(-2).join(" ")}</em>];
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section data-reveal="up" className="flex flex-col gap-5">
      <h2 className="text-h4">{title}</h2>
      {children}
    </section>
  );
}

function Rows({ rows }: { rows: { label: ReactNode; value: ReactNode; key: string }[] }) {
  return (
    <dl className="flex flex-col border-b border-ink">
      {rows.map((r) => (
        <div key={r.key} className="flex items-center justify-between gap-6 border-t border-ink py-3 text-small">
          <dt>{r.label}</dt>
          <dd className="text-right">{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function briefPdf(ps: PSDetail) {
  const total = rubricTotal(ps) || 1;
  return makePdf([
    {
      text: `${ps.code} - ${PREP_LABEL[ps.prep]} - set by ${ps.club.name}`,
      size: 10,
      gap: 10,
    },
    { text: ps.title, size: 22, gap: 10 },
    { text: ps.summary, gap: 16 },
    { text: "Overview", size: 14 },
    { text: ps.problem, gap: 14 },
    { text: "Deliverables", size: 14 },
    ...ps.deliverables.map((d) => ({ text: `- ${d}` })),
    { text: "", gap: 10 },
    { text: "Judging", size: 14 },
    ...ps.rubric.map((c) => ({
      text: `${c.name}: ${Math.round((c.points / total) * 100)}%`,
    })),
    { text: "", gap: 10 },
    { text: "Key dates", size: 14 },
    ...(ps.releaseAt ? [{ text: `Released: ${fmtDay(ps.releaseAt)}` }] : []),
    ...(ps.deadline ? [{ text: `Final submission: ${fmtDayTime(ps.deadline)}` }] : []),
    {
      text: `Presentations: ${fmtDayRange(ps.presentationsStart, ps.presentationsEnd)}`,
    },
  ]);
}

function ResourceLink({ r }: { r: Resource }) {
  const label = r.kind === "link" ? "Link" : r.format;
  const cls = "inline-flex items-center gap-1.5 underline-offset-4 hover:underline";
  if (r.kind === "link" && r.url) {
    return (
      <a href={r.url} target="_blank" rel="noreferrer" className={cls}>
        {label} <ArrowUpRight size={14} />
      </a>
    );
  }
  return (
    <button
      type="button"
      className={cls}
      onClick={() =>
        download(
          new Blob([`${r.name}\n\nPrototype file. The real portal serves the club's upload.`], { type: "text/plain" }),
          `${r.name}.txt`,
        )
      }
    >
      {label}
      {r.sizeBytes ? ` · ${fmtBytes(r.sizeBytes)}` : ""} <ArrowUpRight size={14} />
    </button>
  );
}

/** The side card: facts and the one action that fits the visitor. */
function ActionCard({ ps }: { ps: PSDetail }) {
  const { data: session } = useSession();
  const qc = useQueryClient();
  const register = useMutation({
    mutationFn: () => api.hostel.register(ps.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["public", "problem", ps.id] });
      qc.invalidateQueries({ queryKey: ["hostel"] });
    },
  });

  const state = ps.viewer?.state;
  const viewer = state?.kind;
  let primary: ReactNode = null;
  if (!session) {
    primary =
      ps.status.kind === "closed" ? null : (
        <LinkButton href={`/login?role=hostel&next=/problem-statements/${ps.id}`} variant="filled" size="lg" full>
          Log in to participate
        </LinkButton>
      );
  } else if (session.role === "hostel" && viewer) {
    if (viewer === "not_registered") {
      primary = (
        <Button variant="filled" size="lg" full loading={register.isPending} onClick={() => register.mutate()}>
          Register
        </Button>
      );
    } else if (viewer === "registered" || viewer === "draft") {
      primary = (
        <LinkButton href={`/hostel/${ps.id}`} variant="filled" size="lg" full>
          Open submission
        </LinkButton>
      );
    } else if (viewer === "submitted") {
      primary = (
        <LinkButton href={`/hostel/${ps.id}/receipt`} variant="filled" size="lg" full icon="arrow">
          View your submission
        </LinkButton>
      );
    }
  }

  return (
    <aside className="flex flex-col gap-4 rounded-lg bg-page p-4 md:gap-6 md:p-8">
      <div className="flex flex-wrap gap-2">
        <Tag>{PREP_LABEL[ps.prep]}</Tag>
        {state && viewer !== "not_registered" && viewer !== "coming_soon" && viewer !== "closed" ? (
          <HostelStatusBadge state={state} />
        ) : (
          <PublicStatusBadge status={ps.status} />
        )}
      </div>
      <dl className="flex flex-col">
        {[
          ["Points", `Up to ${ps.points}`],
          ["Team", `Up to ${ps.maxTeam} members`],
          ["Due", ps.deadline ? fmtDayTime(ps.deadline) : "To be set"],
          ["Set by", ps.club.shortName],
        ].map(([k, v]) => (
          <div key={k} className="flex items-center justify-between gap-4 border-t border-ink py-3 text-small">
            <dt>{k}</dt>
            <dd className="text-right">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-col gap-3">
        {primary}
        <Button size="lg" full icon="download" onClick={() => download(briefPdf(ps), `${ps.code}-${ps.id}.pdf`)}>
          Download PS (PDF)
        </Button>
        <FormError error={register.error} />
      </div>
    </aside>
  );
}

function DetailSkeleton() {
  return (
    <>
      <div className="bg-page px-4 py-16 md:px-[141px] md:py-20">
        <div className="mx-auto flex max-w-[1158px] flex-col gap-10 lg:flex-row lg:items-center lg:justify-between">
          <Skeleton className="h-40 w-full max-w-[480px]" />
          <Skeleton className="aspect-[3/2] w-full max-w-[360px] rounded-lg" />
        </div>
      </div>
      <div className="h-[600px] bg-surface" />
    </>
  );
}

export function PSDetailView({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data: ps, error, refetch } = useProblem(id);

  if (error) {
    return (
      <div className="bg-page px-4 py-16 md:px-[141px]">
        <div className="mx-auto max-w-[1158px]">
          <ErrorState error={error} onRetry={() => refetch()} />
        </div>
      </div>
    );
  }
  if (!ps) return <DetailSkeleton />;

  const total = rubricTotal(ps) || 1;
  const dates = [
    ps.releaseAt && {
      key: "released",
      label: ps.status.kind === "coming_soon" ? "Releases" : "Released",
      value: fmtDay(ps.releaseAt),
    },
    ps.midEvaluationAt && {
      key: "mid",
      label: "Mid evaluation",
      value: fmtDay(ps.midEvaluationAt),
    },
    ps.deadline && {
      key: "final",
      label: "Final submission",
      value: fmtDayTime(ps.deadline),
    },
    {
      key: "pres",
      label: "Presentations",
      value: fmtDayRange(ps.presentationsStart, ps.presentationsEnd),
    },
  ].filter(Boolean) as { key: string; label: string; value: string }[];

  return (
    <>
      <div className="bg-page px-4 pt-10 pb-14 md:px-[141px] md:pt-24 md:pb-24">
        <div className="mx-auto flex max-w-[1158px] flex-col-reverse gap-10 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex max-w-[600px] flex-col gap-6 md:gap-10">
            <Lines as="h1" className="text-h1">
              {splitTitle(ps.title)}
            </Lines>
            <p className="text-small md:max-w-[400px]">{ps.summary}</p>
          </div>
          {ps.coverImage && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={ps.coverImage}
              alt=""
              className="aspect-[3/2] w-full rounded-lg object-cover lg:mr-4 lg:w-[420px] lg:rotate-3 xl:w-[500px]"
            />
          )}
        </div>
      </div>

      <div className="bg-surface px-4 pt-10 pb-20 md:px-[141px] md:pt-14 md:pb-[120px]">
        <div className="mx-auto flex max-w-[1158px] flex-col-reverse gap-12 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex flex-col gap-14 lg:w-[560px] xl:w-[684px]">
            <Section title="Overview">
              <div className="flex flex-col gap-4 text-small">
                {ps.problem.split(/\n\n+/).map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            </Section>
            <Section title="Deliverables">
              <ul className="flex list-disc flex-col gap-1 pl-4 text-small">
                {ps.deliverables.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            </Section>
            <Section title="Judging">
              <Rows
                rows={ps.rubric.map((c) => ({
                  key: c.id,
                  label: c.name,
                  value: `${Math.round((c.points / total) * 100)}%`,
                }))}
              />
            </Section>
            <Section title="Key dates">
              <Rows rows={dates} />
            </Section>
            {ps.resources.length > 0 && (
              <Section title="Resources">
                <Rows
                  rows={ps.resources.map((r) => ({
                    key: r.id,
                    label: r.name,
                    value: <ResourceLink r={r} />,
                  }))}
                />
              </Section>
            )}
          </div>
          {/* The CTA card stays in view while the brief scrolls past. */}
          <div className="sticky-side lg:w-[320px] lg:shrink-0 lg:self-start xl:w-[376px]">
            <ActionCard ps={ps} />
          </div>
        </div>
      </div>
    </>
  );
}
