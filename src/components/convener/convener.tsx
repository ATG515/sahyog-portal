"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { use, useState } from "react";
import { Swap } from "@/components/motion/page-transition";
import { PSHeader } from "@/components/layout/detail-parts";
import { StatusBadge, Tag, type Tone } from "@/components/ui/badges";
import { BackButton, Button } from "@/components/ui/button";
import { Panel, Stat } from "@/components/ui/cards";
import { DateField, MultiSelectField, SelectField, TextField } from "@/components/ui/fields";
import { Cell, List, Row, RowTitle, Thumb } from "@/components/ui/list";
import { Modal } from "@/components/ui/modal";
import { EmptyState, ErrorState, FormError, PageSkeleton, Skeleton } from "@/components/ui/states";
import { Tabs } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { ApiError, api, type ConvenerPSStage, type JudgeInput, type SeasonSettings } from "@/lib/api";
import { cn } from "@/lib/cn";
import { PREP_LABEL } from "@/lib/domain";
import { fmtDayTime, fmtNumber, plural } from "@/lib/format";
import { download } from "@/lib/pdf";
import type { Judge } from "@/lib/types";
import { Lines } from "@/components/motion/lines";

const keys = {
  overview: ["convener", "overview"] as const,
  problem: (id: string) => ["convener", "problem", id] as const,
  settings: ["convener", "settings"] as const,
  judges: ["convener", "judges"] as const,
  assignable: ["convener", "assignable"] as const,
  results: ["convener", "results"] as const,
};

type Tab = "overview" | "manage" | "results";
const TABS: { value: Tab; label: string }[] = [
  { value: "overview", label: "Overview" },
  { value: "manage", label: "Manage" },
  { value: "results", label: "Results" },
];

const STAGE: Record<ConvenerPSStage, { tone: Tone; label: string }> = {
  coming_soon: { tone: "neutral", label: "Coming soon" },
  open: { tone: "info", label: "Open" },
  judging: { tone: "warning", label: "Judging" },
  judged: { tone: "success", label: "Judged" },
};

const StageBadge = ({ stage }: { stage: ConvenerPSStage }) => (
  <StatusBadge tone={STAGE[stage].tone}>{STAGE[stage].label}</StatusBadge>
);

/** "Sahyog 2026" with the year in italic. */
function SeasonTitle({ name }: { name: string }) {
  const [first, ...rest] = name.split(" ");
  return (
    <Lines as="h1" className="text-h1">
      {first} {rest.length > 0 && <em>{rest.join(" ")}</em>}
    </Lines>
  );
}

/* ---------- Page with tabs ---------- */

export function ConvenerHome() {
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const tab = (TABS.find((t) => t.value === search.get("tab"))?.value ?? "overview") as Tab;
  const { data: overview } = useQuery({
    queryKey: keys.overview,
    queryFn: () => api.convener.overview(),
  });

  return (
    <div className="flex flex-col gap-8 md:gap-10">
      {overview ? <SeasonTitle name={overview.seasonName} /> : <Skeleton className="h-14 w-60" />}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Tabs
          label="Sections"
          value={tab}
          tabs={TABS}
          onChange={(t) => router.replace(t === "overview" ? pathname : `${pathname}?tab=${t}`, { scroll: false })}
        />
        {tab === "results" && <SheetButton />}
      </div>
      <Swap id={tab}>
        <div>
          {tab === "overview" && <Overview />}
          {tab === "manage" && <Manage />}
          {tab === "results" && <Results />}
        </div>
      </Swap>
    </div>
  );
}

/* ---------- C1: overview ---------- */

function Overview() {
  const { data, error, refetch } = useQuery({
    queryKey: keys.overview,
    queryFn: () => api.convener.overview(),
  });
  if (error) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (!data) return <Skeleton className="h-[560px] rounded-lg" />;

  return (
    <Panel>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        <Stat surface="page" value={data.stats.problems} label="Problem statements" />
        <Stat surface="page" value={data.stats.hostels} label="Hostels" />
        <Stat surface="page" value={data.stats.entries} label="Entries" />
        <Stat value={`${data.stats.scoredPercent}%`} label="Scored" highlight />
      </div>
      <Panel surface="page" title="Problem statements">
        <List
          label="Problem statements"
          columns={[
            { label: "Problem statement" },
            { label: "Club", width: "md:w-[110px]" },
            { label: "Entries", width: "md:w-[90px]" },
            { label: "Scored", width: "md:w-[80px]" },
            { label: "Stage", width: "md:w-[130px]" },
            { label: "Action", width: "md:w-[90px]", hideLabel: true },
          ]}
        >
          {data.rows.map((r) => (
            <Row key={r.ps.id}>
              <Cell className="flex items-center gap-4">
                <Thumb src={r.ps.coverImage} />
                <RowTitle>{r.ps.title}</RowTitle>
              </Cell>
              <Cell width="md:w-[110px]" className="flex items-center gap-2">
                <Tag>
                  <abbr title={r.ps.club.name} className="no-underline">
                    {r.ps.club.shortName}
                  </abbr>
                </Tag>
                <span className="md:hidden">
                  <StageBadge stage={r.stage} />
                </span>
              </Cell>
              <Cell width="md:w-[90px]" className="text-small" mobileLabel="Entries">
                {r.entries}/{r.registered}
              </Cell>
              <Cell width="md:w-[80px]" className="text-small" mobileLabel="Scored">
                {r.scoredPercent}%
              </Cell>
              <Cell width="md:w-[130px]" className="hidden md:block">
                <StageBadge stage={r.stage} />
              </Cell>
              <Cell width="md:w-[90px]" align="right">
                <LinkView href={`/convener/${r.ps.id}`} />
              </Cell>
            </Row>
          ))}
        </List>
      </Panel>
    </Panel>
  );
}

function LinkView({ href }: { href: string }) {
  const router = useRouter();
  return (
    <Button size="sm" icon="arrow" fullMobile onClick={() => router.push(href)}>
      View
    </Button>
  );
}

/* ---------- PS detail ---------- */

export function ConvenerProblem({ params }: { params: Promise<{ psId: string }> }) {
  const { psId } = use(params);
  const { data, error, refetch } = useQuery({
    queryKey: keys.problem(psId),
    queryFn: () => api.convener.problem(psId),
  });
  if (error) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (!data) return <PageSkeleton />;

  const statusBadge = (e: (typeof data.entries)[number]) =>
    e.status === "missed" ? (
      <StatusBadge tone="error">Missed</StatusBadge>
    ) : e.status === "submitted" ? (
      e.late ? (
        <StatusBadge tone="warning">Late</StatusBadge>
      ) : (
        <StatusBadge tone="success">Submitted</StatusBadge>
      )
    ) : (
      <StatusBadge tone="neutral">{e.status === "draft" ? "Draft" : "Registered"}</StatusBadge>
    );

  return (
    <div className="flex flex-col gap-8 md:gap-10">
      <div>
        <BackButton href="/convener" />
      </div>
      <PSHeader
        image={data.ps.coverImage}
        title={data.ps.title}
        tags={
          <>
            <Tag>{PREP_LABEL[data.ps.prep]}</Tag>
            <Tag>{data.ps.club.name}</Tag>
            <StageBadge stage={data.stage} />
          </>
        }
      />
      <Panel title="Judges">
        {data.judges.length === 0 ? (
          <EmptyState title="No judges yet" />
        ) : (
          <List
            label="Judges"
            columns={[
              { label: "Judge" },
              { label: "Scored", width: "md:w-[120px]" },
              { label: "Status", width: "md:w-[140px]" },
            ]}
          >
            {data.judges.map((j) => (
              <Row key={j.name}>
                <Cell>
                  <RowTitle>{j.name}</RowTitle>
                </Cell>
                <Cell width="md:w-[120px]" className="text-small" mobileLabel="Scored">
                  {j.total ? `${j.scored}/${j.total}` : "–"}
                </Cell>
                <Cell width="md:w-[140px]">
                  {j.submitted ? (
                    <StatusBadge tone="success">Submitted</StatusBadge>
                  ) : j.scored > 0 ? (
                    <StatusBadge tone="warning">In progress</StatusBadge>
                  ) : (
                    <StatusBadge tone="neutral">Not started</StatusBadge>
                  )}
                </Cell>
              </Row>
            ))}
          </List>
        )}
      </Panel>
      <Panel title="Entries">
        {data.entries.length === 0 ? (
          <EmptyState title="No entries yet" />
        ) : (
          <List
            label="Entries"
            columns={[
              { label: "Hostel" },
              { label: "Entry", width: "md:w-[90px]" },
              { label: "Submitted", width: "md:w-[150px]" },
              { label: "Status", width: "md:w-[120px]" },
              { label: "Mean score", width: "md:w-[100px]" },
              { label: "Points", width: "md:w-[80px]", align: "right" },
            ]}
          >
            {data.entries.map((e) => (
              <Row key={e.hostel}>
                <Cell>
                  <RowTitle>{e.hostel}</RowTitle>
                </Cell>
                <Cell width="md:w-[90px]" className="text-small" mobileLabel="Entry">
                  {e.label ? e.label.replace(/^Entry\s+/, "") : "–"}
                </Cell>
                <Cell width="md:w-[150px]" className="text-small" mobileLabel="Submitted">
                  {e.submittedAt ? fmtDayTime(e.submittedAt) : "–"}
                </Cell>
                <Cell width="md:w-[120px]">{statusBadge(e)}</Cell>
                <Cell width="md:w-[100px]" className="text-small" mobileLabel="Mean score">
                  {e.meanScore ?? "–"}
                </Cell>
                <Cell width="md:w-[80px]" align="right" className="text-h5" mobileLabel="Points">
                  {e.points ?? "–"}
                </Cell>
              </Row>
            ))}
          </List>
        )}
      </Panel>
    </div>
  );
}

/* ---------- C2: manage ---------- */

function Manage() {
  return (
    <Panel>
      <SettingsForm />
      <Judges />
    </Panel>
  );
}

const WINDOWS = [0, 15, 30, 60, 120];
const PENALTIES = [0, 5, 10, 15, 20, 25];

function SettingsForm() {
  const { data, error, refetch } = useQuery({
    queryKey: keys.settings,
    queryFn: () => api.convener.settings(),
  });
  if (error) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (!data) return <Skeleton className="h-[480px] rounded-lg" />;
  return <SettingsFields key={JSON.stringify(data)} initial={data} />;
}

function SettingsFields({ initial }: { initial: SeasonSettings }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [s, setS] = useState(initial);
  const dirty = JSON.stringify(s) !== JSON.stringify(initial);

  const save = useMutation({
    mutationFn: () => api.convener.saveSettings(s),
    onSuccess: () => {
      qc.invalidateQueries();
      toast("Dates and rules saved");
    },
  });
  const fields = save.error instanceof ApiError ? (save.error.fields ?? {}) : {};

  const setLevel = (i: number, patch: Partial<SeasonSettings["prepLevels"][number]>) =>
    setS((x) => ({
      ...x,
      prepLevels: x.prepLevels.map((p, j) => (j === i ? { ...p, ...patch } : p)),
    }));

  const options = (values: number[], current: number, fmt: (n: number) => string) =>
    [...new Set([...values, current])].sort((a, b) => a - b).map((n) => ({ value: String(n), label: fmt(n) }));

  return (
    <Panel surface="page" title="Dates and rules">
      <div className="flex flex-col gap-5">
        {s.prepLevels.map((p, i) => (
          <div key={p.level} className="grid gap-5 md:grid-cols-2 md:gap-6">
            <DateField
              label={`${PREP_LABEL[p.level]} release`}
              value={p.releaseAt}
              defaultTime={{ h: 10, min: 0 }}
              onChange={(releaseAt) => setLevel(i, { releaseAt })}
            />
            <DateField
              label={`${PREP_LABEL[p.level]} deadline`}
              value={p.deadline}
              error={fields[`${p.level}.deadline`]}
              onChange={(deadline) => setLevel(i, { deadline })}
            />
          </div>
        ))}
        <div className="grid gap-5 md:grid-cols-2 md:gap-6">
          <SelectField
            label="Late window"
            value={String(s.lateWindowMinutes)}
            options={options(WINDOWS, s.lateWindowMinutes, (n) => (n === 0 ? "None" : plural(n, "minute")))}
            onChange={(v) => setS((x) => ({ ...x, lateWindowMinutes: Number(v) }))}
          />
          <SelectField
            label="Late penalty"
            value={String(s.latePenaltyPercent)}
            options={options(PENALTIES, s.latePenaltyPercent, (n) => `${n}% of score`)}
            onChange={(v) => setS((x) => ({ ...x, latePenaltyPercent: Number(v) }))}
          />
        </div>
      </div>
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <Button variant="filled" fullMobile disabled={!dirty} loading={save.isPending} onClick={() => save.mutate()}>
          Save changes
        </Button>
        <FormError error={save.error} />
      </div>
    </Panel>
  );
}

function Judges() {
  const { data, error, refetch } = useQuery({
    queryKey: keys.judges,
    queryFn: () => api.convener.judges(),
  });
  const [editing, setEditing] = useState<Judge | "new" | null>(null);

  return (
    <Panel
      surface="page"
      title="Judges"
      action={
        <Button size="sm" icon="plus" onClick={() => setEditing("new")}>
          Add judge
        </Button>
      }
    >
      {error ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : !data ? (
        <Skeleton className="h-[280px]" />
      ) : data.length === 0 ? (
        <EmptyState title="No judges yet" className="bg-surface" />
      ) : (
        <List
          label="Judges"
          columns={[
            { label: "Judge" },
            { label: "Email", width: "md:w-[200px]" },
            { label: "Judging", width: "md:w-[90px]" },
            { label: "Action", width: "md:w-[90px]", hideLabel: true },
          ]}
        >
          {data.map((j) => (
            <Row key={j.id}>
              <Cell>
                <RowTitle>{j.name}</RowTitle>
              </Cell>
              <Cell width="md:w-[200px]" className="truncate text-small">
                {j.email}
              </Cell>
              <Cell width="md:w-[90px]" className="text-small" mobileLabel="Judging">
                <span title={j.psTitles.join(", ")}>{j.psIds.length} PS</span>
              </Cell>
              <Cell width="md:w-[90px]" align="right">
                <Button size="sm" icon="edit" fullMobile onClick={() => setEditing(j)}>
                  Edit
                </Button>
              </Cell>
            </Row>
          ))}
        </List>
      )}
      <JudgeModal
        key={editing === null ? "closed" : editing === "new" ? "new" : editing.id}
        judge={editing}
        onClose={() => setEditing(null)}
      />
    </Panel>
  );
}

function JudgeModal({ judge, onClose }: { judge: Judge | "new" | null; onClose: () => void }) {
  const qc = useQueryClient();
  const toast = useToast();
  const existing = judge && judge !== "new" ? judge : null;
  const [input, setInput] = useState<JudgeInput>({
    name: existing?.name ?? "",
    email: existing?.email ?? "",
    psIds: existing?.psIds ?? [],
  });
  const { data: problems } = useQuery({
    queryKey: keys.assignable,
    queryFn: () => api.convener.assignablePS(),
    enabled: judge !== null,
  });

  const done = (message: string) => {
    qc.invalidateQueries({ queryKey: ["convener"] });
    toast(message);
    onClose();
  };
  const save = useMutation({
    mutationFn: () => (existing ? api.convener.updateJudge(existing.id, input) : api.convener.addJudge(input)),
    onSuccess: (j) => done(existing ? "Judge updated" : `${j.name} added`),
  });
  const remove = useMutation({
    mutationFn: () => api.convener.removeJudge(existing!.id),
    onSuccess: () => done(`${existing!.name} removed`),
  });
  const [confirmRemove, setConfirmRemove] = useState(false);
  const fields = save.error instanceof ApiError ? (save.error.fields ?? {}) : {};
  const chosen = (problems ?? []).filter((p) => input.psIds.includes(p.id));

  return (
    <Modal
      open={judge !== null}
      onClose={onClose}
      title={existing ? "Edit judge" : "Add judge"}
      actions={
        confirmRemove ? (
          <>
            <Button onClick={() => setConfirmRemove(false)}>Keep</Button>
            <Button variant="destructive" loading={remove.isPending} onClick={() => remove.mutate()}>
              Remove judge
            </Button>
          </>
        ) : (
          <>
            {existing && (
              <Button variant="remove" icon="trash" className="md:mr-auto" onClick={() => setConfirmRemove(true)}>
                Remove
              </Button>
            )}
            <Button onClick={onClose}>Cancel</Button>
            <Button variant="filled" loading={save.isPending} onClick={() => save.mutate()}>
              {existing ? "Save" : "Add judge"}
            </Button>
          </>
        )
      }
    >
      {confirmRemove ? (
        <p className="text-body">Their saved scores go too. This can’t be undone.</p>
      ) : (
        <div className="flex flex-col gap-5">
          <TextField
            label="Name"
            value={input.name}
            error={fields.name}
            onChange={(name) => setInput((x) => ({ ...x, name }))}
          />
          <TextField
            label="IITG email"
            type="email"
            inputMode="email"
            value={input.email}
            error={fields.email}
            onChange={(email) => setInput((x) => ({ ...x, email }))}
          />
          <div className="flex flex-col gap-3">
            <MultiSelectField
              label="Problem statements to judge"
              value={input.psIds}
              error={fields.psIds}
              options={(problems ?? []).map((p) => ({
                value: p.id,
                label: p.title,
              }))}
              onChange={(psIds) => setInput((x) => ({ ...x, psIds }))}
            />
            {chosen.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {chosen.map((p) => (
                  <Tag key={p.id}>{p.shortTitle}</Tag>
                ))}
              </div>
            )}
          </div>
          {save.error instanceof ApiError && !save.error.fields && <FormError error={save.error} />}
          <FormError error={remove.error} />
        </div>
      )}
    </Modal>
  );
}

/* ---------- C3: results ---------- */

function SheetButton() {
  const toast = useToast();
  const sheet = useMutation({
    mutationFn: () => api.convener.resultsSheet(),
    onSuccess: (url) => download(url, "sahyog-results.csv"),
    onError: () => toast({ tone: "error", message: "Couldn’t make the sheet." }),
  });
  return (
    <Button icon="download" loading={sheet.isPending} onClick={() => sheet.mutate()}>
      Download sheet
    </Button>
  );
}

function Results() {
  const { data, error, refetch } = useQuery({
    queryKey: keys.results,
    queryFn: () => api.convener.results(),
  });
  if (error) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (!data) return <Skeleton className="h-[560px] rounded-lg" />;
  if (!data.ready) {
    return (
      <Panel>
        <EmptyState title="No scores yet">Standings appear once judges start scoring.</EmptyState>
      </Panel>
    );
  }

  const [first, second, third] = data.standings;
  const podium = [second, first, third].filter(Boolean);
  const rest = data.standings.slice(3);

  return (
    <Panel>
      <ol className="grid gap-4 md:grid-cols-3 md:items-stretch md:gap-4">
        {podium.map((s) => (
          <li
            key={s.hostel.id}
            className={cn(
              "flex flex-col gap-5 rounded-lg p-4 md:gap-6",
              s.rank === 1 ? "order-first bg-panel md:order-none" : "bg-page",
            )}
          >
            <div className="aspect-[3/2] w-full overflow-hidden rounded-md bg-inset md:aspect-auto md:h-[211px]">
              {s.hostel.photo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={s.hostel.photo} alt="" className="size-full object-cover" />
              )}
            </div>
            <div className="flex items-center gap-4 px-2 pb-2">
              <span className="font-display text-[88px] leading-[0.8]" aria-label={`Rank ${s.rank}`}>
                {s.rank}
              </span>
              <div className="flex flex-col gap-1">
                <p className="text-h3">{s.hostel.name}</p>
                <p className="text-small">{fmtNumber(s.points)} points</p>
              </div>
            </div>
          </li>
        ))}
      </ol>
      {rest.length > 0 && (
        <Panel surface="page" title="All hostels">
          <List
            label="All hostels"
            columns={[
              { label: "Hostel" },
              { label: "Best PS", width: "md:w-[140px]" },
              { label: "Points", width: "md:w-[110px]" },
            ]}
          >
            {rest.map((s) => (
              <Row key={s.hostel.id}>
                <Cell>
                  <RowTitle>
                    {s.rank}. {s.hostel.name} Hostel
                  </RowTitle>
                </Cell>
                <Cell width="md:w-[140px]" className="text-small" mobileLabel="Best PS">
                  {s.bestPS ?? "–"}
                </Cell>
                <Cell width="md:w-[110px]" className="text-small" mobileLabel="Points">
                  {fmtNumber(s.points)} points
                </Cell>
              </Row>
            ))}
          </List>
        </Panel>
      )}
    </Panel>
  );
}
