"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { use } from "react";
import { Greeting } from "@/components/layout/app-shell";
import { Lines } from "@/components/motion/lines";
import { PSHeader, SplitLayout } from "@/components/layout/detail-parts";
import { StatusBadge, Tag, type Tone } from "@/components/ui/badges";
import { BackButton, Button, LinkButton } from "@/components/ui/button";
import { GROUP, MEDIA_CARD, MEDIA_TEXT, Panel, Stat } from "@/components/ui/cards";
import { Lock, Plus } from "@/components/ui/icons";
import { Cell, List, Row, RowTitle } from "@/components/ui/list";
import { EmptyState, ErrorState, PageSkeleton, Skeleton } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { ApiError, api, type ClubPSState, type ClubPSSummary } from "@/lib/api";
import { cn } from "@/lib/cn";
import { PREP_LABEL } from "@/lib/domain";
import { fmtDay, fmtDayTime, plural } from "@/lib/format";
import { useSession } from "@/lib/hooks/session";
import { download } from "@/lib/pdf";
import type { EntryStatus } from "@/lib/types";

export const clubKeys = {
  dashboard: ["club", "dashboard"] as const,
  editor: (psId: string) => ["club", "editor", psId] as const,
  tracking: (psId: string) => ["club", "tracking", psId] as const,
  entries: (psId: string) => ["club", "entries", psId] as const,
};

export function ClubStateBadge({ state }: { state: ClubPSState }) {
  const map: Record<ClubPSState["kind"], { tone: Tone; label: string }> = {
    draft: { tone: "neutral", label: "Draft" },
    scheduled: {
      tone: "info",
      label: state.kind === "scheduled" ? `Opens ${fmtDay(state.opensAt)}` : "",
    },
    live: { tone: "info", label: "Live" },
    closed: { tone: "neutral", label: "Closed" },
  };
  const s = map[state.kind];
  return <StatusBadge tone={s.tone}>{s.label}</StatusBadge>;
}

/** Creates a draft and opens it in the editor. */
function useNewPS() {
  const router = useRouter();
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: () => api.club.createDraft(),
    onSuccess: (ps) => {
      qc.invalidateQueries({ queryKey: clubKeys.dashboard });
      router.push(`/club/${ps.id}/edit`);
    },
    onError: (err) =>
      toast({
        tone: "error",
        message: err instanceof ApiError ? err.message : "Couldn’t start a draft.",
      }),
  });
}

/* ---------- O1 / P0: dashboard ---------- */

function PSCardRow({ item }: { item: ClubPSSummary }) {
  const { ps, state } = item;
  const editable = state.kind === "draft" || state.kind === "scheduled";
  const stats =
    state.kind === "live" || state.kind === "closed"
      ? [
          { value: item.registered, label: "Registered" },
          { value: item.submitted, label: "Submitted" },
          state.kind === "live"
            ? { value: plural(state.daysLeft, "day"), label: "Left" }
            : {
                value: item.deadline ? fmtDay(item.deadline) : "–",
                label: "Closed",
              },
        ]
      : state.kind === "scheduled"
        ? [
            { value: fmtDay(state.opensAt), label: "Release" },
            {
              value: item.deadline ? fmtDay(item.deadline) : "–",
              label: "Deadline",
            },
          ]
        : [{ value: `${state.step}/4`, label: "Steps done" }];

  return (
    <article data-reveal="up" className={MEDIA_CARD}>
      <div className="aspect-[3/2] w-full shrink-0 overflow-hidden rounded-md bg-inset lg:w-[480px]">
        {ps.coverImage && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={ps.coverImage} alt="" className="size-full object-cover" />
        )}
      </div>
      <div className={MEDIA_TEXT}>
        <div className={GROUP}>
          <div className="flex flex-wrap items-center gap-2">
            <Tag>{PREP_LABEL[ps.prep]}</Tag>
            <ClubStateBadge state={state} />
          </div>
          <Lines as="h2" className="text-h2">
            {ps.title || "Untitled problem statement"}
          </Lines>
        </div>
        <dl className="flex flex-wrap gap-6 md:gap-8">
          {stats.map((s) => (
            <div key={s.label} className="flex flex-col-reverse gap-1">
              <dt className="text-small">{s.label}</dt>
              <dd className="text-h3">{s.value}</dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-col gap-2 md:flex-row md:gap-3">
          {state.kind === "draft" ? (
            <LinkButton href={`/club/${ps.id}/edit`} variant="filled" icon="arrow" fullMobile>
              Continue
            </LinkButton>
          ) : (
            <LinkButton href={`/club/${ps.id}`} variant="filled" icon="arrow" fullMobile>
              {state.kind === "closed" ? "View entries" : "View tracking"}
            </LinkButton>
          )}
          {editable && state.kind !== "draft" && (
            <LinkButton href={`/club/${ps.id}/edit?step=review`} icon="edit" fullMobile>
              Edit details
            </LinkButton>
          )}
          {!editable && (
            <LinkButton href={`/problem-statements/${ps.id}`} fullMobile>
              View page
            </LinkButton>
          )}
        </div>
      </div>
    </article>
  );
}

function FirstPS() {
  const create = useNewPS();
  return (
    <article data-reveal="up" className={MEDIA_CARD}>
      <button
        type="button"
        onClick={() => create.mutate()}
        disabled={create.isPending}
        aria-label="Add your first problem statement"
        className="group grid aspect-[3/2] w-full shrink-0 place-items-center rounded-[12px] transition-colors hover:bg-tint lg:w-[480px]"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3csvg width='100%25' height='100%25' xmlns='http://www.w3.org/2000/svg'%3e%3crect width='100%25' height='100%25' fill='none' rx='12' ry='12' stroke='%230A0A0A' stroke-width='1.5' stroke-dasharray='8%2c 8' stroke-linecap='square'/%3e%3c/svg%3e\")",
        }}
      >
        <span className="grid size-[72px] place-items-center rounded-full bg-surface transition-transform group-hover:scale-105">
          <Plus size={28} />
        </span>
      </button>
      <div className={cn(MEDIA_TEXT, GROUP)}>
        <Lines as="h2" className="text-h2">
          Add your first problem statement
        </Lines>
        <p className="text-body">Hostels see it on its release date. You can keep editing it until then.</p>
      </div>
    </article>
  );
}

export function ClubDashboard() {
  const { data: session } = useSession();
  const create = useNewPS();
  const { data, error, refetch } = useQuery({
    queryKey: clubKeys.dashboard,
    queryFn: () => api.club.dashboard(),
  });

  return (
    <div className="flex flex-col gap-10 md:gap-12">
      <Greeting name={session?.greetingName ?? ""} />
      {error ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : !data ? (
        <Skeleton className="h-[340px] rounded-lg" />
      ) : data.items.length === 0 ? (
        <FirstPS />
      ) : (
        <>
          <div className="flex flex-col gap-6">
            {data.items.map((item) => (
              <PSCardRow key={item.ps.id} item={item} />
            ))}
          </div>
          <div>
            <Button icon="plus" fullMobile loading={create.isPending} onClick={() => create.mutate()}>
              Add another problem statement
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

/* ---------- O2 / O3: tracking and entries ---------- */

const ENTRY_STATUS: Record<EntryStatus, { tone: Tone; label: string }> = {
  submitted: { tone: "success", label: "Submitted" },
  draft: { tone: "neutral", label: "Draft" },
  registered: { tone: "neutral", label: "Registered" },
};

export function ClubTrackingView({ params }: { params: Promise<{ psId: string }> }) {
  const { psId } = use(params);
  const tracking = useQuery({
    queryKey: clubKeys.tracking(psId),
    queryFn: () => api.club.tracking(psId),
  });
  const closed = tracking.data?.state.kind === "closed";
  const entries = useQuery({
    queryKey: clubKeys.entries(psId),
    queryFn: () => api.club.entries(psId),
    enabled: closed,
    retry: false,
  });

  if (tracking.error) return <ErrorState error={tracking.error} onRetry={() => tracking.refetch()} />;
  if (!tracking.data || (closed && entries.isPending)) return <PageSkeleton />;

  // After the deadline and the late window, entries replace tracking.
  if (entries.data) return <EntriesView data={entries.data} psId={psId} />;

  const t = tracking.data;
  const dueBadge =
    t.state.kind === "live" ? (
      <StatusBadge tone="warning">
        {t.stats.daysLeft === 0 ? "Due today" : `Due in ${plural(t.stats.daysLeft, "day")}`}
      </StatusBadge>
    ) : (
      <ClubStateBadge state={t.state} />
    );

  const main = (
    <Panel title="Hostels">
      {t.hostels.length === 0 ? (
        <EmptyState title="No hostels yet" />
      ) : (
        <List
          label="Hostels"
          columns={[
            { label: "Hostel" },
            { label: "Team", width: "md:w-[140px]" },
            { label: "Status", width: "md:w-[120px]" },
          ]}
        >
          {t.hostels.map((h) => (
            <Row key={h.name}>
              <Cell>
                <RowTitle>{h.name}</RowTitle>
              </Cell>
              <Cell width="md:w-[140px]" className="text-small" mobileLabel="Team">
                {h.teamSize ? plural(h.teamSize, "member") : "–"}
              </Cell>
              <Cell width="md:w-[120px]">
                <StatusBadge tone={ENTRY_STATUS[h.status].tone}>{ENTRY_STATUS[h.status].label}</StatusBadge>
              </Cell>
            </Row>
          ))}
        </List>
      )}
    </Panel>
  );

  const side = (
    <aside className="flex flex-col gap-5 rounded-lg bg-inset p-6">
      <span className="grid size-[52px] place-items-center rounded-full bg-ink text-white" aria-hidden>
        <Lock size={22} />
      </span>
      <h2 className="text-h4">Entries open after the deadline</h2>
      <p className="text-body">
        You can see who has submitted, but not what
        {t.deadline ? `, until ${fmtDayTime(t.deadline)}` : ""}.
      </p>
    </aside>
  );

  return (
    <div className="flex flex-col gap-8 md:gap-10">
      <div>
        <BackButton href="/club" />
      </div>
      <PSHeader
        image={t.ps.coverImage}
        title={t.ps.title}
        tags={
          <>
            <Tag>{PREP_LABEL[t.ps.prep]}</Tag>
            {dueBadge}
          </>
        }
      />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-6">
        <Stat value={t.stats.registered} label="Hostels registered" />
        <Stat value={t.stats.submitted} label="Submitted" />
        <Stat value={t.stats.draft} label="Still in draft" />
        <Stat value={t.stats.daysLeft} label={t.stats.daysLeft === 1 ? "Day left" : "Days left"} highlight />
      </div>
      <SplitLayout main={main} side={side} sideWidth="lg:w-[377px]" />
    </div>
  );
}

function EntriesView({ data, psId }: { data: Awaited<ReturnType<typeof api.club.entries>>; psId: string }) {
  const toast = useToast();
  const one = useMutation({
    mutationFn: (e: { entryId: string; label: string }) => api.club.downloadEntry(psId, e.entryId),
    onSuccess: (url, e) => download(url, `${data.ps.code} ${e.label}.txt`),
    onError: () => toast({ tone: "error", message: "Couldn’t download this entry." }),
  });
  const all = useMutation({
    mutationFn: () => api.club.downloadAll(psId),
    onSuccess: (url) => download(url, `${data.ps.code} entries.txt`),
    onError: () => toast({ tone: "error", message: "Couldn’t download the entries." }),
  });

  return (
    <div className="flex flex-col gap-8 md:gap-10">
      <div>
        <BackButton href="/club" />
      </div>
      <PSHeader
        image={data.ps.coverImage}
        title={data.ps.title}
        tags={
          <>
            <Tag>{PREP_LABEL[data.ps.prep]}</Tag>
            <StatusBadge tone="neutral">Closed</StatusBadge>
          </>
        }
      />
      <div className="grid grid-cols-3 gap-3 md:gap-6">
        <Stat value={data.stats.entries} label="Entries" />
        <Stat value={data.stats.late} label="Late" />
        <Stat value={data.stats.missed} label="Missed" />
      </div>
      <Panel
        title="Entries"
        action={
          data.entries.length > 0 && (
            <Button variant="filled" icon="download" fullMobile loading={all.isPending} onClick={() => all.mutate()}>
              Download all (zip)
            </Button>
          )
        }
      >
        {data.entries.length === 0 ? (
          <EmptyState title="No entries" />
        ) : (
          <List
            label="Entries"
            columns={[
              { label: "Entry" },
              { label: "Submitted", width: "md:w-[160px]" },
              { label: "Files", width: "md:w-[90px]" },
              { label: "Status", width: "md:w-[110px]" },
              { label: "Action", width: "md:w-[140px]", hideLabel: true },
            ]}
          >
            {data.entries.map((e) => (
              <Row key={e.entryId}>
                <Cell>
                  <RowTitle>{e.label}</RowTitle>
                </Cell>
                <Cell width="md:w-[160px]" className="text-small" mobileLabel="Submitted">
                  {fmtDayTime(e.submittedAt)}
                </Cell>
                <Cell width="md:w-[90px]" className="text-small" mobileLabel="Files">
                  {plural(e.fileCount, "file")}
                </Cell>
                <Cell width="md:w-[110px]">
                  {e.late ? (
                    <StatusBadge tone="error">Late</StatusBadge>
                  ) : (
                    <StatusBadge tone="success">On time</StatusBadge>
                  )}
                </Cell>
                <Cell width="md:w-[140px]" align="right">
                  <Button
                    size="sm"
                    icon="download"
                    fullMobile
                    disabled={one.isPending && one.variables?.entryId === e.entryId}
                    onClick={() => one.mutate(e)}
                  >
                    Download
                  </Button>
                </Cell>
              </Row>
            ))}
          </List>
        )}
      </Panel>
    </div>
  );
}
