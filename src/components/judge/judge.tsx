"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { use, useEffect, useState } from "react";
import { Greeting } from "@/components/layout/app-shell";
import { DoneCard, PSHeader, SplitLayout } from "@/components/layout/detail-parts";
import { StatusBadge, Tag, type Tone } from "@/components/ui/badges";
import { BackButton, Button, LinkButton } from "@/components/ui/button";
import { Facts, Panel } from "@/components/ui/cards";
import { TextArea, TextField } from "@/components/ui/fields";
import { ArrowUpRight } from "@/components/ui/icons";
import { Cell, List, Row, RowTitle, Thumb } from "@/components/ui/list";
import { Modal } from "@/components/ui/modal";
import { EmptyState, ErrorState, FormError, PageSkeleton, Skeleton } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { ApiError, api, type JudgePSRow, type JudgePSState } from "@/lib/api";
import { cn } from "@/lib/cn";
import { PREP_LABEL } from "@/lib/domain";
import { displayUrl, fmtBytes, fmtDay, fmtDayTime } from "@/lib/format";
import { useSession } from "@/lib/hooks/session";
import { download, makePdf } from "@/lib/pdf";
import { Lines } from "@/components/motion/lines";

const keys = {
  dashboard: ["judge", "dashboard"] as const,
  problem: (psId: string) => ["judge", "problem", psId] as const,
  entry: (psId: string, entryId: string) => ["judge", "entry", psId, entryId] as const,
  review: (psId: string) => ["judge", "review", psId] as const,
};

const JUDGE: Record<JudgePSState["kind"], { tone: Tone; label: string }> = {
  not_open: { tone: "neutral", label: "Not open" },
  to_score: { tone: "info", label: "To score" },
  in_progress: { tone: "warning", label: "In progress" },
  submitted: { tone: "success", label: "Submitted" },
};

/* ---------- J1: dashboard ---------- */

function JudgeRowAction({ row }: { row: JudgePSRow }) {
  const href = `/judge/${row.ps.id}`;
  switch (row.state.kind) {
    case "not_open":
      return null;
    case "submitted":
      return (
        <LinkButton href={`${href}/review`} size="sm" icon="arrow" fullMobile>
          Review scores
        </LinkButton>
      );
    default:
      return (
        <LinkButton href={href} size="sm" icon="arrow" fullMobile>
          Score entries
        </LinkButton>
      );
  }
}

export function JudgeDashboard() {
  const { data: session } = useSession();
  const { data, error, refetch } = useQuery({
    queryKey: keys.dashboard,
    queryFn: () => api.judge.dashboard(),
  });

  return (
    <div className="flex flex-col gap-10 md:gap-12">
      <Greeting name={session?.greetingName ?? ""} />
      {error ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : (
        <Panel title="Your problem statements">
          {!data ? (
            <Skeleton className="h-[200px]" />
          ) : data.length === 0 ? (
            <EmptyState title="No problem statements yet" />
          ) : (
            <List
              label="Your problem statements"
              columns={[
                { label: "Problem statement" },
                { label: "Scored", width: "md:w-[120px]" },
                { label: "Due", width: "md:w-[100px]" },
                { label: "Status", width: "md:w-[140px]" },
                { label: "Action", width: "md:w-[170px]", hideLabel: true },
              ]}
            >
              {data.map((row) => {
                const s = JUDGE[row.state.kind];
                const badge = (
                  <StatusBadge tone={s.tone}>
                    {row.state.kind === "not_open" && row.state.opensAt
                      ? `Opens ${fmtDay(row.state.opensAt)}`
                      : s.label}
                  </StatusBadge>
                );
                return (
                  <Row key={row.ps.id}>
                    <Cell className="flex items-center gap-4">
                      <Thumb src={row.ps.coverImage} />
                      <RowTitle>{row.ps.title}</RowTitle>
                    </Cell>
                    <Cell width="md:w-[120px]" className="text-small" mobileLabel="Scored">
                      {row.state.kind === "not_open" ? "–" : `${row.scored}/${row.total}`}
                    </Cell>
                    <Cell width="md:w-[100px]" className="text-small" mobileLabel="Due">
                      {fmtDay(row.dueAt)}
                    </Cell>
                    <Cell width="md:w-[140px]">{badge}</Cell>
                    <Cell width="md:w-[170px]" align="right">
                      <JudgeRowAction row={row} />
                    </Cell>
                  </Row>
                );
              })}
            </List>
          )}
        </Panel>
      )}
    </div>
  );
}

/* ---------- J2 / J4: entries for one problem ---------- */

export function JudgeProblem({ params }: { params: Promise<{ psId: string }> }) {
  const { psId } = use(params);
  const router = useRouter();
  const qc = useQueryClient();
  const [confirm, setConfirm] = useState(false);
  const { data, error, refetch } = useQuery({
    queryKey: keys.problem(psId),
    queryFn: () => api.judge.problem(psId),
  });

  const submitted = !!data?.submittedAt;
  useEffect(() => {
    if (submitted) router.replace(`/judge/${psId}/review`);
  }, [submitted, router, psId]);

  const submit = useMutation({
    mutationFn: () => api.judge.submitScores(psId),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ["judge"] });
      router.push(`/judge/${psId}/submitted`);
    },
  });

  if (error) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (!data || submitted) return <PageSkeleton />;

  const scored = data.rows.filter((r) => r.total !== null).length;

  const main = (
    <Panel title="Pick an entry to score">
      {data.rows.length === 0 ? (
        <EmptyState title="No entries" />
      ) : (
        <List
          label="Entries"
          columns={[
            { label: "Entry" },
            { label: "Score", width: "md:w-[120px]" },
            { label: "Status", width: "md:w-[120px]" },
            { label: "Action", width: "md:w-[130px]", hideLabel: true },
          ]}
        >
          {data.rows.map((r) => (
            <Row key={r.entryId}>
              <Cell>
                <RowTitle>{r.label}</RowTitle>
              </Cell>
              <Cell width="md:w-[120px]" className="text-small" mobileLabel="Score">
                {r.total === null ? "Not scored yet" : `${r.total}/${r.max}`}
              </Cell>
              <Cell width="md:w-[120px]">
                {r.total === null ? (
                  <StatusBadge tone="neutral">To score</StatusBadge>
                ) : (
                  <StatusBadge tone="success">Saved</StatusBadge>
                )}
              </Cell>
              <Cell width="md:w-[130px]" align="right">
                <LinkButton
                  href={`/judge/${psId}/${r.entryId}`}
                  size="sm"
                  icon={r.total === null ? "arrow" : "edit"}
                  fullMobile
                >
                  {r.total === null ? "Score" : "Edit score"}
                </LinkButton>
              </Cell>
            </Row>
          ))}
        </List>
      )}
    </Panel>
  );

  const side = (
    <Panel as="aside" title="Submit scores">
      <p className="text-h1 leading-none">
        {scored} of {data.rows.length}
      </p>
      <Facts
        rows={[
          { label: "Due", value: fmtDayTime(data.dueAt) },
          { label: "After submit", value: "Scores lock" },
        ]}
      />
      <Button variant="filled" size="lg" full disabled={!data.canSubmit} onClick={() => setConfirm(true)}>
        Submit all scores
      </Button>
    </Panel>
  );

  return (
    <div className="flex flex-col gap-8 md:gap-10">
      <div>
        <BackButton href="/judge" />
      </div>
      <PSHeader image={data.ps.coverImage} title={data.ps.title} tags={<Tag>{PREP_LABEL[data.ps.prep]}</Tag>} />
      <SplitLayout main={main} side={side} />
      <Modal
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Submit all scores?"
        actions={
          <>
            <Button size="sm" onClick={() => setConfirm(false)}>
              Cancel
            </Button>
            <Button size="sm" variant="filled" loading={submit.isPending} onClick={() => submit.mutate()}>
              Submit
            </Button>
          </>
        }
      >
        <p className="text-body">{data.rows.length} entries go to the convener. You can’t change scores after this.</p>
        <FormError error={submit.error} />
      </Modal>
    </div>
  );
}

/* ---------- J3: score one entry ---------- */

function fakeFile(name: string) {
  const blob = makePdf([
    { text: name, size: 18, gap: 10 },
    {
      text: "Placeholder file. In the live portal this is the hostel's upload.",
    },
  ]);
  download(blob, /\.pdf$/i.test(name) ? name : `${name}.pdf`);
}

const href = (url: string) => (/^https?:\/\//.test(url) ? url : `https://${url}`);

export function JudgeEntry({ params }: { params: Promise<{ psId: string; entryId: string }> }) {
  const { psId, entryId } = use(params);
  const { data, error, refetch } = useQuery({
    queryKey: keys.entry(psId, entryId),
    queryFn: () => api.judge.entry(psId, entryId),
  });

  if (error) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (!data) return <PageSkeleton />;
  // Keyed so the form resets when "Save" moves on to the next entry.
  return <EntryView key={entryId} data={data} psId={psId} />;
}

function EntryView({ data, psId }: { data: Awaited<ReturnType<typeof api.judge.entry>>; psId: string }) {
  const router = useRouter();
  const qc = useQueryClient();
  const toast = useToast();
  const [marks, setMarks] = useState<Record<string, string>>(() =>
    Object.fromEntries(data.rubric.map((c) => [c.id, data.score ? String(data.score.marks[c.id] ?? "") : ""])),
  );
  const [comment, setComment] = useState(data.score?.comment ?? "");

  const max = data.rubric.reduce((s, c) => s + c.points, 0);
  const total = data.rubric.reduce((s, c) => {
    const n = Number(marks[c.id]);
    return s + (marks[c.id] !== "" && Number.isFinite(n) ? Math.min(Math.max(n, 0), c.points) : 0);
  }, 0);

  const save = useMutation({
    mutationFn: () =>
      api.judge.saveScore(psId, data.entryId, {
        marks: Object.fromEntries(data.rubric.map((c) => [c.id, marks[c.id] === "" ? NaN : Number(marks[c.id])])),
        comment,
      }),
    onSuccess: async () => {
      toast(`Score saved for ${data.label}`);
      await qc.invalidateQueries({ queryKey: ["judge"] });
      router.push(data.nextEntryId ? `/judge/${psId}/${data.nextEntryId}` : `/judge/${psId}`);
    },
    onError: (err) => {
      if (!(err instanceof ApiError && err.fields)) {
        toast({
          tone: "error",
          message: err instanceof ApiError ? err.message : "Couldn’t save the score.",
        });
      }
    },
  });
  const errors = save.error instanceof ApiError ? (save.error.fields ?? {}) : {};

  const items = [
    ...data.files.map((f) => ({
      key: f.id,
      name: f.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "),
      tag: f.format,
      meta: fmtBytes(f.sizeBytes),
      action: (
        <Button size="sm" icon="download" onClick={() => fakeFile(f.name)}>
          Download
        </Button>
      ),
    })),
    ...data.links.map((l) => ({
      key: l.label,
      name: l.label,
      tag: "Link",
      meta: displayUrl(l.url),
      action: (
        <a
          href={href(l.url)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-full border border-ink px-5 text-btn-sm transition-colors hover:bg-tint"
        >
          Open link <ArrowUpRight size={16} />
        </a>
      ),
    })),
  ];

  const main = (
    <Panel title="Files and links">
      <ul className="flex flex-col">
        {items.map((it) => (
          <li
            key={it.key}
            className="flex flex-col items-start gap-3 border-t border-line py-4 first:border-t-0 first:pt-0 md:flex-row md:items-center md:gap-5 md:px-3 md:first:pt-4"
          >
            <p className="min-w-0 text-h5 md:flex-1 md:truncate">{it.name}</p>
            <span className="md:w-[80px]">
              <Tag>{it.tag}</Tag>
            </span>
            <span className="min-w-0 max-w-full truncate text-small md:w-[110px]">{it.meta}</span>
            <span className="whitespace-nowrap md:flex md:w-[130px] md:justify-end">{it.action}</span>
          </li>
        ))}
      </ul>
      {data.summary && (
        <section className="flex flex-col gap-3 border-t border-line pt-6">
          <h3 className="text-h5">Summary</h3>
          <p className="text-body">{data.summary}</p>
        </section>
      )}
    </Panel>
  );

  const side = (
    <Panel as="aside" title="Score">
      <form
        className="flex flex-col gap-6"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate();
        }}
      >
        <div className="flex flex-col gap-4">
          {data.rubric.map((c) => (
            <div key={c.id} className="flex items-end gap-4">
              <TextField
                label={c.name}
                inputMode="numeric"
                maxLength={3}
                autoComplete="off"
                disabled={data.locked}
                value={marks[c.id]}
                error={errors[c.id]}
                onChange={(v) => setMarks((m) => ({ ...m, [c.id]: v.replace(/\D/g, "") }))}
              />
              <span className={cn("shrink-0 pb-2.5 text-h5", errors[c.id] && "mb-[22px]")}>/ {c.points}</span>
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between border-t border-line pt-5">
          <span className="text-h4">Total</span>
          <span className="text-h3">
            {total} / {max}
          </span>
        </div>
        <TextArea
          label="Comment for the club"
          placeholder="Optional feedback"
          rows={1}
          disabled={data.locked}
          value={comment}
          onChange={setComment}
        />
        {data.locked ? (
          <p className="text-small">Scores are locked.</p>
        ) : (
          <Button type="submit" variant="filled" size="lg" full loading={save.isPending}>
            Save score
          </Button>
        )}
        {save.error instanceof ApiError && save.error.fields && <FormError error={save.error} />}
      </form>
    </Panel>
  );

  return (
    <div className="flex flex-col gap-8 md:gap-10">
      <div>
        <BackButton href={`/judge/${psId}`} />
      </div>
      <header className="flex flex-col items-start gap-4">
        <Tag>{data.ps.title}</Tag>
        <Lines as="h1" className="text-h1">
          Entry <em>{data.label.replace(/^Entry\s+/, "")}</em>
        </Lines>
      </header>
      <SplitLayout main={main} side={side} sideWidth="lg:w-[400px]" />
    </div>
  );
}

/* ---------- J5: submitted ---------- */

export function JudgeSubmitted({ params }: { params: Promise<{ psId: string }> }) {
  const { psId } = use(params);
  const { data, error, refetch } = useQuery({
    queryKey: keys.review(psId),
    queryFn: () => api.judge.review(psId),
  });
  if (error) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (!data) return <PageSkeleton />;
  return (
    <DoneCard
      image={data.ps.coverImage}
      heading={
        <>
          Scores <em>submitted</em>
        </>
      }
      subtitle={data.ps.title}
      rows={[
        { label: "Entries scored", value: `${data.scored}/${data.total}` },
        { label: "Submitted", value: fmtDayTime(data.submittedAt) },
        { label: "Status", value: "Locked, sent to convener" },
      ]}
      actions={
        <>
          <LinkButton href={`/judge/${psId}/review`} variant="filled" icon="arrow" className="flex-1 lg:flex-none">
            Review scores
          </LinkButton>
          <LinkButton href="/judge" iconLeft="back" className="flex-1 lg:flex-none">
            Back
          </LinkButton>
        </>
      }
    />
  );
}

/* ---------- J6: review ---------- */

export function JudgeReviewView({ params }: { params: Promise<{ psId: string }> }) {
  const { psId } = use(params);
  const { data, error, refetch } = useQuery({
    queryKey: keys.review(psId),
    queryFn: () => api.judge.review(psId),
  });
  if (error) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (!data) return <PageSkeleton />;

  return (
    <div className="flex flex-col gap-8 md:gap-10">
      <div>
        <BackButton href="/judge" />
      </div>
      <PSHeader
        image={data.ps.coverImage}
        title={data.ps.title}
        tags={
          <>
            <Tag>{PREP_LABEL[data.ps.prep]}</Tag>
            <StatusBadge tone="success">Scores locked</StatusBadge>
          </>
        }
      />
      <Panel title="Your scores">
        <div className="-mx-5 overflow-x-auto px-5 md:mx-0 md:px-0">
          <table className="w-full min-w-[640px] border-collapse text-left">
            <thead>
              <tr className="border-b border-ink align-bottom">
                <th scope="col" className="w-[30%] pr-4 pb-3 text-caption uppercase">
                  Entry
                </th>
                {data.rubric.map((c) => (
                  <th key={c.id} scope="col" className="pr-4 pb-3 text-caption uppercase">
                    {c.name}
                  </th>
                ))}
                <th scope="col" className="pb-3 text-caption uppercase">
                  Total
                </th>
              </tr>
            </thead>
            <tbody>
              {data.rows.map((r) => (
                <tr key={r.label} className="border-b border-ink last:border-b-0">
                  <th scope="row" className="py-4 pr-4 text-left text-h5">
                    {r.label}
                  </th>
                  {data.rubric.map((c) => (
                    <td key={c.id} className="py-4 pr-4 text-small">
                      {r.marks[c.id]}
                    </td>
                  ))}
                  <td className="py-4 text-h4">{r.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
