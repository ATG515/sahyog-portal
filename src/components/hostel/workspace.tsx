"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { startTransition, use, useEffect, useRef, useState, type ReactNode } from "react";
import { Swap } from "@/components/motion/page-transition";
import { PSHeader, SplitLayout } from "@/components/layout/detail-parts";
import { HostelStatusBadge } from "@/components/public/ps-status";
import { Tag } from "@/components/ui/badges";
import { BackButton, Button, LinkButton } from "@/components/ui/button";
import { Facts, Panel } from "@/components/ui/cards";
import { Dropzone } from "@/components/ui/dropzone";
import { Checkbox, TextArea, TextField } from "@/components/ui/fields";
import { LinkIcon, Trash } from "@/components/ui/icons";
import { ErrorState, FormError, PageSkeleton } from "@/components/ui/states";
import { StepIndicator } from "@/components/ui/steps";
import { useToast } from "@/components/ui/toast";
import { ApiError, api, type HostelPSState, type SubmissionDraft, type Workspace } from "@/lib/api";
import { cn } from "@/lib/cn";
import { PREP_LABEL } from "@/lib/domain";
import { displayUrl, fmtBytes, fmtDayTime, fmtTime, plural } from "@/lib/format";
import { useSeason } from "@/lib/hooks/queries";
import type { Entry, SubmissionFile, TeamMember } from "@/lib/types";

const STEPS = ["Team", "Submission", "Review"];
const STEP_PARAM = ["team", "submission", "review"] as const;

export const workspaceKey = (psId: string) => ["hostel", "workspace", psId] as const;

/* ---------- Shared pieces ---------- */

export function entryState(entry: Entry, deadline: string | null): HostelPSState {
  if (entry.status === "submitted") {
    const late = !!(deadline && entry.submittedAt && new Date(entry.submittedAt) > new Date(deadline));
    return { kind: "submitted", late };
  }
  return { kind: entry.status };
}

function WorkspaceHeader({ ws }: { ws: Workspace }) {
  return (
    <PSHeader
      image={ws.ps.coverImage}
      title={ws.ps.title}
      tags={
        <>
          <Tag>{PREP_LABEL[ws.ps.prep]}</Tag>
          <HostelStatusBadge state={entryState(ws.entry, ws.ps.deadline)} />
        </>
      }
    />
  );
}

const Layout = SplitLayout;

function SidePanel({
  title,
  rows,
  children,
}: {
  title: string;
  rows: { label: string; value: ReactNode }[];
  children: ReactNode;
}) {
  return (
    <Panel as="aside" title={title}>
      <Facts rows={rows} />
      <div className="flex flex-col gap-3">{children}</div>
    </Panel>
  );
}

function useDueRows(ws: Workspace) {
  const { data: season } = useSeason();
  const rows: { label: string; value: ReactNode }[] = [
    {
      label: "Due",
      value: ws.ps.deadline ? fmtDayTime(ws.ps.deadline) : "To be set",
    },
  ];
  if (ws.lateBy !== null) {
    rows.push({
      label: "Late",
      value: (
        <span className="text-warning">
          {plural(ws.lateBy, "minute")}
          {season ? `, −${season.latePenaltyPercent}% on points` : ""}
        </span>
      ),
    });
    if (ws.closesAt) rows.push({ label: "Closes", value: fmtTime(ws.closesAt) });
  }
  return rows;
}

function FileRow({
  file,
  action,
}: {
  file: Pick<SubmissionFile, "name" | "format" | "sizeBytes">;
  action?: ReactNode;
}) {
  return (
    <li className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-md border border-line px-4 py-3 md:flex-nowrap md:py-4">
      <p className="min-w-0 basis-full truncate text-h5 md:basis-auto md:flex-1">{file.name}</p>
      <Tag className="md:w-[56px] md:justify-center">{file.format}</Tag>
      <span className="text-small md:w-[72px]">{fmtBytes(file.sizeBytes)}</span>
      {action && <span className="ml-auto">{action}</span>}
    </li>
  );
}

function useEntryUpdater(psId: string) {
  const qc = useQueryClient();
  return (entry: Entry) => {
    qc.setQueryData<Workspace>(workspaceKey(psId), (ws) => (ws ? { ...ws, entry } : ws));
    qc.invalidateQueries({ queryKey: ["hostel", "dashboard"] });
  };
}

const fieldsOf = (err: unknown) => (err instanceof ApiError ? (err.fields ?? {}) : {});

/* ---------- Step 1: Team ---------- */

interface Row {
  key: number;
  name: string;
  roll: string;
}

let rowSeq = 0;
const nextKey = () => ++rowSeq;
const blank = (): Row => ({ key: nextKey(), name: "", roll: "" });

function TeamStep({ ws, onDone }: { ws: Workspace; onDone: () => void }) {
  const toast = useToast();
  const setEntry = useEntryUpdater(ws.ps.id);
  const [rows, setRows] = useState<Row[]>(() => {
    const filled = ws.entry.team.map((m) => ({ key: nextKey(), ...m }));
    return filled.length < ws.ps.maxTeam ? [...filled, blank()] : filled;
  });

  const isBlank = (r: Row) => !r.name.trim() && !r.roll.trim();
  const members = rows.filter((r) => !isBlank(r));

  const save = useMutation({
    mutationFn: (team: TeamMember[]) => api.hostel.saveTeam(ws.ps.id, team),
    onSuccess: (entry) => {
      setEntry(entry);
      onDone();
    },
    onError: (err) => {
      if (!(err instanceof ApiError && err.fields))
        toast({
          tone: "error",
          message: err instanceof ApiError ? err.message : "Couldn’t save the team.",
        });
    },
  });

  // Field errors come back indexed by member; map them onto rows.
  const errors = fieldsOf(save.error);
  const errorFor = (r: Row, field: "name" | "roll") => {
    const i = members.indexOf(r);
    return i >= 0 ? errors[`team.${i}.${field}`] : undefined;
  };

  const update = (key: number, patch: Partial<Row>) =>
    setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  const main = (
    <Panel title="Your team">
      <ul className="flex flex-col gap-5">
        {rows.map((r, i) => (
          <li key={r.key} className="flex items-start gap-3">
            <div className="grid flex-1 grid-cols-1 gap-x-3 gap-y-4 sm:grid-cols-2">
              <TextField
                label="Name"
                placeholder="Full name"
                autoComplete="off"
                value={r.name}
                error={errorFor(r, "name")}
                onChange={(name) => update(r.key, { name })}
              />
              <TextField
                label="Roll number"
                placeholder="e.g. 230104001"
                inputMode="numeric"
                maxLength={9}
                autoComplete="off"
                value={r.roll}
                error={errorFor(r, "roll")}
                onChange={(roll) => update(r.key, { roll: roll.replace(/\D/g, "") })}
              />
            </div>
            {rows.length > 1 && (
              <button
                type="button"
                tabIndex={isBlank(r) ? -1 : undefined}
                aria-hidden={isBlank(r) || undefined}
                aria-label={`Remove ${r.name || `member ${i + 1}`}`}
                onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))}
                className={cn(
                  "mt-5 grid size-8 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-tint hover:text-error",
                  isBlank(r) && "invisible",
                )}
              >
                <Trash size={16} />
              </button>
            )}
          </li>
        ))}
      </ul>
      {rows.length < ws.ps.maxTeam && (
        <div>
          <Button size="sm" icon="plus" onClick={() => setRows((rs) => [...rs, blank()])}>
            Add member
          </Button>
        </div>
      )}
    </Panel>
  );

  const side = (
    <SidePanel
      title="Team"
      rows={[{ label: "Members", value: `${members.length}/${ws.ps.maxTeam}` }, ...useDueRows(ws)]}
    >
      <Button
        variant="filled"
        size="lg"
        full
        icon="arrow"
        loading={save.isPending}
        disabled={members.length === 0}
        onClick={() => save.mutate(members.map(({ name, roll }) => ({ name, roll })))}
      >
        Continue to submission
      </Button>
      {save.error instanceof ApiError && save.error.fields && <FormError error={save.error} />}
    </SidePanel>
  );

  return <Layout main={main} side={side} />;
}

/* ---------- Step 2: Submission ---------- */

function useAutosave(ws: Workspace) {
  const setEntry = useEntryUpdater(ws.ps.id);
  const [draft, setDraft] = useState<SubmissionDraft>({
    prototypeUrl: ws.entry.prototypeUrl,
    videoUrl: ws.entry.videoUrl,
    summary: ws.entry.summary,
  });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef(draft);
  const dirty = useRef(false);

  const save = useMutation({
    mutationFn: (d: SubmissionDraft) => api.hostel.saveSubmission(ws.ps.id, d),
    onSuccess: (entry) => setEntry(entry),
  });
  const { mutateAsync } = save;

  const flush = async () => {
    if (timer.current) clearTimeout(timer.current);
    if (!dirty.current) return true;
    dirty.current = false;
    try {
      await mutateAsync(latest.current);
      return true;
    } catch {
      dirty.current = true;
      return false;
    }
  };

  const change = (patch: Partial<SubmissionDraft>) => {
    const next = { ...latest.current, ...patch };
    latest.current = next;
    dirty.current = true;
    setDraft(next);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), 800);
  };

  // Save what is pending when leaving the step.
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
      if (dirty.current) void mutateAsync(latest.current).catch(() => {});
    },
    [mutateAsync],
  );

  return { draft, change, flush, save };
}

function SubmissionStep({ ws, onBack, onDone }: { ws: Workspace; onBack: () => void; onDone: () => void }) {
  const toast = useToast();
  const setEntry = useEntryUpdater(ws.ps.id);
  const { draft, change, flush, save } = useAutosave(ws);
  const errors = fieldsOf(save.error);
  const fail = (err: unknown) =>
    toast({
      tone: "error",
      message: err instanceof ApiError ? err.message : "Something went wrong.",
    });

  const add = useMutation({
    mutationFn: ({ files }: { files: { name: string; sizeBytes: number }[]; restore?: boolean }) =>
      api.hostel.addFiles(ws.ps.id, files),
    onSuccess: (entry, { files, restore }) => {
      setEntry(entry);
      toast(restore ? `${files[0].name} restored` : files.length === 1 ? "File added" : `${files.length} files added`);
    },
    onError: fail,
  });
  const remove = useMutation({
    mutationFn: (file: SubmissionFile) => api.hostel.removeFile(ws.ps.id, file.id),
    onSuccess: (entry, file) => {
      setEntry(entry);
      toast({
        message: `${file.name} removed`,
        action: {
          label: "Undo",
          onClick: () =>
            add.mutate({
              files: [{ name: file.name, sizeBytes: file.sizeBytes }],
              restore: true,
            }),
        },
      });
    },
    onError: fail,
  });

  const [going, setGoing] = useState(false);
  const next = async () => {
    setGoing(true);
    const ok = await flush();
    setGoing(false);
    if (ok) onDone();
  };

  const saving = save.isPending || add.isPending || remove.isPending;
  const files = ws.entry.files;

  const main = (
    <Panel title="Your submission">
      <Dropzone
        label="Drop files here"
        onFiles={(fs) =>
          add.mutate({
            files: fs.map((f) => ({ name: f.name, sizeBytes: f.size })),
          })
        }
      />
      {files.length > 0 && (
        <ul className="flex flex-col gap-3" aria-label="Files">
          {files.map((f) => (
            <FileRow
              key={f.id}
              file={f}
              action={
                <Button
                  size="sm"
                  variant="remove"
                  icon="trash"
                  disabled={remove.isPending && remove.variables?.id === f.id}
                  onClick={() => remove.mutate(f)}
                >
                  Remove
                </Button>
              }
            />
          ))}
        </ul>
      )}
      <div className="flex flex-col gap-5">
        <TextField
          label="Prototype link"
          placeholder="Paste a link"
          inputMode="url"
          value={draft.prototypeUrl}
          error={errors.prototypeUrl}
          onChange={(prototypeUrl) => change({ prototypeUrl })}
        />
        <TextField
          label="Video link"
          placeholder="Paste a link (optional)"
          inputMode="url"
          value={draft.videoUrl}
          error={errors.videoUrl}
          onChange={(videoUrl) => change({ videoUrl })}
        />
        <TextArea
          label="Summary"
          placeholder="What you built, in a few lines"
          rows={1}
          maxLength={600}
          value={draft.summary}
          error={errors.summary}
          onChange={(summary) => change({ summary })}
        />
      </div>
    </Panel>
  );

  const side = (
    <SidePanel
      title="Submission"
      rows={[
        {
          label: "Autosaved",
          value: saving ? "Saving…" : fmtTime(ws.entry.updatedAt),
        },
        { label: "Files", value: files.length },
        ...useDueRows(ws),
      ]}
    >
      <Button variant="filled" size="lg" full icon="arrow" loading={going} onClick={next}>
        Review and submit
      </Button>
      <Button size="lg" full iconLeft="back" className="lg:hidden" onClick={onBack}>
        Back
      </Button>
    </SidePanel>
  );

  return <Layout main={main} side={side} />;
}

/* ---------- Step 3: Review ---------- */

const CHECKS = [
  "No hostel name or logo in any file",
  "All team members are listed",
  "Files open without a password",
  "Links are set to anyone can view",
];

function ReviewStep({
  ws,
  onBack,
  onSubmitted,
}: {
  ws: Workspace;
  onBack: (step: number) => void;
  onSubmitted: () => void;
}) {
  const setEntry = useEntryUpdater(ws.ps.id);
  const qc = useQueryClient();
  const [checked, setChecked] = useState<boolean[]>(() => CHECKS.map(() => false));
  const { entry } = ws;
  const links = [
    entry.prototypeUrl && { label: "Prototype", url: entry.prototypeUrl },
    entry.videoUrl && { label: "Video", url: entry.videoUrl },
  ].filter(Boolean) as { label: string; url: string }[];

  const missing: { text: string; step: number }[] = [];
  if (entry.team.length === 0) missing.push({ text: "Add your team", step: 0 });
  if (entry.files.length === 0 && !entry.prototypeUrl)
    missing.push({ text: "Add a file or a prototype link", step: 1 });
  if (!entry.summary) missing.push({ text: "Add a summary", step: 1 });

  const submit = useMutation({
    mutationFn: () => api.hostel.submit(ws.ps.id),
    onSuccess: (e) => {
      setEntry(e);
      qc.invalidateQueries({ queryKey: ["public"] });
      onSubmitted();
    },
  });

  const ready = missing.length === 0 && checked.every(Boolean);
  const resubmit = entry.submittedAt !== null;

  const main = (
    <Panel title="Check before you submit">
      <div className="flex flex-col gap-3 rounded-lg bg-panel p-5 md:p-7">
        <h3 className="text-h4">Keep it anonymous</h3>
        <p className="text-body">
          Judges score entries without knowing the hostel. Remove your hostel name and logo from every file.
        </p>
      </div>
      <ul className="flex flex-col gap-1">
        {CHECKS.map((label, i) => (
          <li key={label}>
            <button
              type="button"
              role="checkbox"
              aria-checked={checked[i]}
              onClick={() => setChecked((c) => c.map((v, j) => (j === i ? !v : v)))}
              className="flex items-center gap-2.5 py-1.5 text-small"
            >
              <Checkbox checked={checked[i]} />
              {label}
            </button>
          </li>
        ))}
      </ul>
      {missing.length > 0 && (
        <ul className="flex flex-col gap-2 rounded-lg bg-error-bg p-5 text-small text-error" role="alert">
          {missing.map((m) => (
            <li key={m.text} className="flex items-center justify-between gap-4">
              {m.text}
              <button type="button" className="underline underline-offset-2" onClick={() => onBack(m.step)}>
                {STEPS[m.step]}
              </button>
            </li>
          ))}
        </ul>
      )}
      <section className="flex flex-col gap-4">
        <h3 className="text-h5">What you are submitting</h3>
        <ul className="flex flex-col gap-3">
          {entry.files.map((f) => (
            <FileRow key={f.id} file={f} />
          ))}
          {links.map((l) => (
            <li key={l.label} className="flex items-center gap-4 rounded-md border border-line px-4 py-3 md:py-4">
              <LinkIcon size={18} className="shrink-0" />
              <p className="text-h5">{l.label}</p>
              <a
                href={/^https?:/.test(l.url) ? l.url : `https://${l.url}`}
                target="_blank"
                rel="noreferrer"
                className="min-w-0 truncate text-small underline underline-offset-2"
              >
                {displayUrl(l.url)}
              </a>
            </li>
          ))}
          {entry.summary && (
            <li className="rounded-md border border-line px-4 py-3 text-small md:py-4">{entry.summary}</li>
          )}
        </ul>
      </section>
    </Panel>
  );

  const side = (
    <SidePanel
      title="Ready to submit"
      rows={[
        { label: "Team", value: plural(entry.team.length, "member") },
        { label: "Files", value: entry.files.length },
        { label: "Links", value: links.length },
        ...useDueRows(ws),
      ]}
    >
      <Button
        variant="filled"
        size="lg"
        full
        disabled={!ready}
        loading={submit.isPending}
        onClick={() => submit.mutate()}
      >
        {resubmit ? "Resubmit entry" : "Submit entry"}
      </Button>
      <Button size="lg" full iconLeft="back" onClick={() => onBack(1)}>
        Back
      </Button>
      <FormError error={submit.error} />
    </SidePanel>
  );

  return <Layout main={main} side={side} />;
}

/* ---------- Page ---------- */

function Closed({ ws }: { ws: Workspace }) {
  return (
    <Panel title="Submissions are closed" className="items-start">
      <p className="text-body">This problem statement no longer takes entries.</p>
      <LinkButton href="/hostel" iconLeft="back">
        Dashboard
      </LinkButton>
      <span className="sr-only">{ws.ps.title}</span>
    </Panel>
  );
}

export function HostelWorkspace({ params }: { params: Promise<{ psId: string }> }) {
  const { psId } = use(params);
  const router = useRouter();
  const search = useSearchParams();
  const {
    data: ws,
    error,
    refetch,
  } = useQuery({
    queryKey: workspaceKey(psId),
    queryFn: () => api.hostel.workspace(psId),
  });

  const requested = STEP_PARAM.indexOf(search.get("step") as (typeof STEP_PARAM)[number]);
  const [step, setStep] = useState<number | null>(requested >= 0 ? requested : null);
  const current = step ?? (ws ? (ws.entry.team.length === 0 ? 0 : 1) : 0);

  // A submitted entry that can no longer change has only a receipt.
  const toReceipt = !!ws && !ws.editable && ws.entry.status === "submitted";
  useEffect(() => {
    if (toReceipt) router.replace(`/hostel/${psId}/receipt`);
  }, [toReceipt, router, psId]);

  const go = (i: number) => {
    // In a transition, so the step crossfades.
    startTransition(() => setStep(i));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (error) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (!ws || toReceipt) return <PageSkeleton />;

  const maxReachable = ws.entry.team.length === 0 ? 0 : 2;

  return (
    <div className="flex flex-col gap-8 md:gap-10">
      <div>
        <BackButton href="/hostel" />
      </div>
      <WorkspaceHeader ws={ws} />
      {!ws.editable ? (
        <Closed ws={ws} />
      ) : (
        <>
          <StepIndicator steps={STEPS} current={current} maxReachable={maxReachable} onStep={go} />
          <Swap id={String(current)}>
            <div>
              {current === 0 && <TeamStep key="team" ws={ws} onDone={() => go(1)} />}
              {current === 1 && <SubmissionStep key="submission" ws={ws} onBack={() => go(0)} onDone={() => go(2)} />}
              {current === 2 && (
                <ReviewStep
                  key="review"
                  ws={ws}
                  onBack={go}
                  onSubmitted={() => router.push(`/hostel/${psId}/receipt`)}
                />
              )}
            </div>
          </Swap>
        </>
      )}
    </div>
  );
}
