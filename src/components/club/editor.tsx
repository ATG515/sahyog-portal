"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { startTransition, use, useEffect, useRef, useState } from "react";
import { Swap } from "@/components/motion/page-transition";
import { SplitLayout } from "@/components/layout/detail-parts";
import { StatusBadge, Tag } from "@/components/ui/badges";
import { BackButton, Button, LinkButton } from "@/components/ui/button";
import { Facts, Panel } from "@/components/ui/cards";
import { Dropzone } from "@/components/ui/dropzone";
import { DateField, SelectField, TextArea, TextField } from "@/components/ui/fields";
import { Cell, List, Row, RowTitle } from "@/components/ui/list";
import { Modal } from "@/components/ui/modal";
import { ErrorState, FormError, PageSkeleton } from "@/components/ui/states";
import { StepIndicator } from "@/components/ui/steps";
import { Tabs } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { ApiError, api, type PSInput } from "@/lib/api";
import { PREP_LABEL, rubricTotal } from "@/lib/domain";
import { displayUrl, fileFormat, fmtBytes, fmtDay, fmtDayTime, fmtTime, plural } from "@/lib/format";
import type { Criterion, PrepLevel, ProblemStatement, Resource } from "@/lib/types";
import { clubKeys } from "./club";
import { Lines } from "@/components/motion/lines";

const STEPS = ["Basics", "Brief", "Judging", "Review"];
const STEP_PARAM = ["basics", "brief", "judging", "review"] as const;
const PREPS: PrepLevel[] = ["high", "mid", "low"];

type Form = Pick<
  PSInput,
  "title" | "prep" | "coverImage" | "summary" | "problem" | "releaseAt" | "deadline" | "rubric" | "resources"
> & { deliverables: string };

type Errors = Partial<Record<keyof Form, string>>;

const toForm = (ps: ProblemStatement): Form => ({
  title: ps.title,
  prep: ps.prep,
  coverImage: ps.coverImage,
  summary: ps.summary,
  problem: ps.problem,
  deliverables: ps.deliverables.join("\n"),
  releaseAt: ps.releaseAt,
  deadline: ps.deadline,
  rubric: ps.rubric,
  resources: ps.resources,
});

const toInput = (patch: Partial<Form>): Partial<PSInput> => {
  const { deliverables, ...rest } = patch;
  return deliverables === undefined
    ? rest
    : {
        ...rest,
        deliverables: deliverables
          .split("\n")
          .map((d) => d.trim())
          .filter(Boolean),
      };
};

/** Field checks for one step; the server repeats them on publish. */
function checkStep(f: Form, step: number): Errors {
  const e: Errors = {};
  if (step === 0) {
    if (!f.coverImage) e.coverImage = "Add a cover photo";
    if (!f.title.trim()) e.title = "Add a title";
  }
  if (step === 1) {
    if (!f.summary.trim()) e.summary = "Add a summary";
    if (!f.problem.trim()) e.problem = "Describe the problem";
    if (!f.deliverables.trim()) e.deliverables = "Add what hostels submit";
  }
  if (step === 2) {
    if (!f.releaseAt) e.releaseAt = "Pick a release date";
    if (!f.deadline) e.deadline = "Pick a deadline";
    else if (f.releaseAt && new Date(f.deadline) <= new Date(f.releaseAt)) e.deadline = "Must be after the release";
    if (f.rubric.length === 0) e.rubric = "Add at least one criterion";
  }
  return e;
}

/** Cover photos are stored as a 1200x800 JPEG so they survive a reload. */
function coverFromFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const w = 1200;
      const h = 800;
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return reject(new Error("No canvas"));
      const scale = Math.max(w / img.width, h / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL("image/jpeg", 0.82));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Not an image"));
    };
    img.src = url;
  });
}

const uid = (p: string) => `${p}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/* ---------- Page ---------- */

export function ClubEditor({ params }: { params: Promise<{ psId: string }> }) {
  const { psId } = use(params);
  const { data, error, refetch } = useQuery({
    queryKey: clubKeys.editor(psId),
    queryFn: () => api.club.editor(psId),
  });

  if (error) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (!data) return <PageSkeleton />;
  if (!data.editable) {
    return (
      <div className="flex flex-col gap-8">
        <div>
          <BackButton href="/club" />
        </div>
        <Panel title="This problem statement is live" className="items-start">
          <p className="text-body">Live problem statements can’t be edited.</p>
          <LinkButton href={`/club/${psId}`} icon="arrow">
            View tracking
          </LinkButton>
        </Panel>
      </div>
    );
  }
  return <EditorForm key={data.ps.id} ps={data.ps} />;
}

function EditorForm({ ps }: { ps: ProblemStatement }) {
  const router = useRouter();
  const search = useSearchParams();
  const qc = useQueryClient();
  const toast = useToast();
  const isDraft = ps.publishState === "draft";

  const [form, setForm] = useState<Form>(() => toForm(ps));
  const [errors, setErrors] = useState<Errors>({});
  const [savedAt, setSavedAt] = useState(ps.updatedAt);

  const firstOpen = (() => {
    const f = toForm(ps);
    for (let i = 0; i < 3; i++) if (Object.keys(checkStep(f, i)).length) return i;
    return 3;
  })();
  const requested = STEP_PARAM.indexOf(search.get("step") as (typeof STEP_PARAM)[number]);
  const [step, setStep] = useState(requested >= 0 ? Math.min(requested, firstOpen) : isDraft ? firstOpen : 3);

  /* Autosave: patches collect and go out 800 ms after the last change. */
  const pending = useRef<Partial<Form>>({});
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const save = useMutation({
    mutationFn: (patch: Partial<Form>) => api.club.saveDraft(ps.id, toInput(patch)),
    onSuccess: (saved) => {
      setSavedAt(saved.updatedAt);
      qc.setQueryData(clubKeys.editor(ps.id), (d: { ps: ProblemStatement; editable: boolean } | undefined) =>
        d ? { ...d, ps: saved } : d,
      );
      qc.invalidateQueries({ queryKey: clubKeys.dashboard });
      qc.invalidateQueries({ queryKey: ["public"] });
    },
    onError: (err) => {
      if (err instanceof ApiError && err.fields) setErrors((e) => ({ ...e, ...err.fields }));
      else
        toast({
          tone: "error",
          message: err instanceof ApiError ? err.message : "Couldn’t save. Check your connection.",
        });
    },
  });
  const { mutateAsync } = save;

  const flush = async () => {
    if (timer.current) clearTimeout(timer.current);
    const patch = pending.current;
    if (!Object.keys(patch).length) return true;
    pending.current = {};
    try {
      await mutateAsync(patch);
      return true;
    } catch {
      return false;
    }
  };

  const change = (patch: Partial<Form>) => {
    setForm((f) => ({ ...f, ...patch }));
    setErrors((e) => {
      const next = { ...e };
      for (const k of Object.keys(patch)) delete next[k as keyof Form];
      return next;
    });
    pending.current = { ...pending.current, ...patch };
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), 800);
  };

  // A prep level brings its season dates; show them once saved.
  const changePrep = async (prep: PrepLevel) => {
    change({ prep });
    await flush();
    const fresh = qc.getQueryData<{ ps: ProblemStatement }>(clubKeys.editor(ps.id))?.ps;
    if (fresh)
      setForm((f) => ({
        ...f,
        releaseAt: fresh.releaseAt,
        deadline: fresh.deadline,
      }));
  };

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
      if (Object.keys(pending.current).length) void mutateAsync(pending.current).catch(() => {});
    },
    [mutateAsync],
  );

  const reachable = (() => {
    for (let i = 0; i < 3; i++) if (Object.keys(checkStep(form, i)).length) return i;
    return 3;
  })();

  const go = (i: number) => {
    // In a transition, so the step crossfades.
    startTransition(() => setStep(i));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const [busy, setBusy] = useState(false);
  const next = async () => {
    const e = checkStep(form, step);
    if (Object.keys(e).length) {
      setErrors(e);
      return;
    }
    setBusy(true);
    const ok = await flush();
    setBusy(false);
    if (ok) go(step + 1);
  };

  const publish = useMutation({
    mutationFn: async () => {
      if (!(await flush())) throw new ApiError("invalid", "Fix the details first.");
      return api.club.publish(ps.id);
    },
    onSuccess: async (p) => {
      qc.invalidateQueries({ queryKey: ["club"] });
      qc.invalidateQueries({ queryKey: ["public"] });
      const now = new Date(await api.now());
      toast(
        p.releaseAt && new Date(p.releaseAt) > now
          ? `Published. Hostels see it on ${fmtDay(p.releaseAt)}`
          : "Published. Hostels can see it now",
      );
      router.push("/club");
    },
    onError: (err) => {
      if (err instanceof ApiError && err.fields) setErrors(err.fields);
    },
  });

  const [confirmDelete, setConfirmDelete] = useState(false);
  const remove = useMutation({
    mutationFn: () => api.club.deleteDraft(ps.id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["club"] });
      toast("Draft deleted");
      router.push("/club");
    },
  });

  const statusRow = {
    label: "Status",
    value: isDraft ? "Draft" : `Opens ${ps.releaseAt ? fmtDay(ps.releaseAt) : ""}`,
  };
  const savedRow = {
    label: "Autosaved",
    value: save.isPending ? "Saving…" : fmtTime(savedAt),
  };
  const stepRow = { label: "Step", value: `${step + 1}/4` };

  const sideRows =
    step === 3
      ? [
          {
            label: "Release",
            value: form.releaseAt ? fmtDay(form.releaseAt) : "–",
          },
          {
            label: "Deadline",
            value: form.deadline ? fmtDayTime(form.deadline) : "–",
          },
          {
            label: "Rubric",
            value: plural(form.rubric.length, "criterion", "criteria"),
          },
        ]
      : step === 2
        ? [statusRow, { label: "Rubric total", value: `${rubricTotal(form)} points` }, stepRow]
        : [statusRow, savedRow, stepRow];

  const side = (
    <Panel as="aside" title="Problem statement">
      <Facts rows={sideRows} />
      <div className="flex flex-col gap-3">
        {step < 3 ? (
          <Button variant="filled" size="lg" full icon="arrow" loading={busy} onClick={next}>
            Continue
          </Button>
        ) : isDraft ? (
          <>
            <Button variant="filled" size="lg" full loading={publish.isPending} onClick={() => publish.mutate()}>
              Publish
            </Button>
            <Button variant="remove" size="lg" full icon="trash" onClick={() => setConfirmDelete(true)}>
              Delete draft
            </Button>
          </>
        ) : (
          <LinkButton href="/club" variant="filled" size="lg" full>
            Done
          </LinkButton>
        )}
        {step > 0 && (
          <Button size="lg" full iconLeft="back" className="lg:hidden" onClick={() => go(step - 1)}>
            Back
          </Button>
        )}
        <FormError error={publish.error} />
      </div>
    </Panel>
  );

  const stepProps = { form, errors, change };
  const main =
    step === 0 ? (
      <BasicsStep {...stepProps} changePrep={changePrep} />
    ) : step === 1 ? (
      <BriefStep {...stepProps} />
    ) : step === 2 ? (
      <JudgingStep {...stepProps} />
    ) : (
      <ReviewStep form={form} isDraft={isDraft} errors={errors} onEdit={go} />
    );

  return (
    <div className="flex flex-col gap-8 md:gap-10">
      <div>
        <BackButton href="/club" />
      </div>
      <Lines as="h1" className="text-h1">
        {isDraft ? "New problem statement" : "Edit problem statement"}
      </Lines>
      <StepIndicator steps={STEPS} current={step} maxReachable={reachable} onStep={go} />
      <SplitLayout
        main={
          <Swap id={String(step)}>
            <div>{main}</div>
          </Swap>
        }
        side={side}
      />
      <Modal
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title="Delete this draft?"
        actions={
          <>
            <Button size="sm" onClick={() => setConfirmDelete(false)}>
              Cancel
            </Button>
            <Button size="sm" variant="destructive" loading={remove.isPending} onClick={() => remove.mutate()}>
              Delete
            </Button>
          </>
        }
      >
        <p className="text-body">The draft and its resources go for good.</p>
        <FormError error={remove.error} />
      </Modal>
    </div>
  );
}

/* ---------- Steps ---------- */

interface StepProps {
  form: Form;
  errors: Errors;
  change: (patch: Partial<Form>) => void;
}

function BasicsStep({ form, errors, change, changePrep }: StepProps & { changePrep: (p: PrepLevel) => void }) {
  const toast = useToast();
  const pick = async (files: File[]) => {
    try {
      change({ coverImage: await coverFromFile(files[0]) });
    } catch {
      toast({ tone: "error", message: "Use a JPG or PNG photo." });
    }
  };
  return (
    <Panel title="Basics">
      {form.coverImage ? (
        <div className="flex flex-col gap-3">
          <div className="relative aspect-[3/2] w-full overflow-hidden rounded-lg bg-inset">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={form.coverImage} alt="Cover photo" className="size-full object-cover" />
          </div>
          <div className="flex gap-3">
            <ReplaceCover onFile={(f) => pick([f])} />
            <Button size="sm" variant="remove" icon="trash" onClick={() => change({ coverImage: null })}>
              Remove
            </Button>
          </div>
        </div>
      ) : (
        <Dropzone
          label="Drop a cover photo"
          accept="image/*"
          multiple={false}
          onFiles={pick}
          error={errors.coverImage}
        />
      )}
      <div className="flex flex-col gap-5">
        <TextField
          label="Title"
          placeholder="What should hostels solve?"
          value={form.title}
          error={errors.title}
          onChange={(title) => change({ title })}
        />
        <SelectField
          label="Prep level"
          value={form.prep}
          options={PREPS.map((p) => ({ value: p, label: PREP_LABEL[p] }))}
          onChange={changePrep}
        />
      </div>
    </Panel>
  );
}

function ReplaceCover({ onFile }: { onFile: (f: File) => void }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <Button size="sm" onClick={() => input.current?.click()}>
        Replace photo
      </Button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFile(f);
          e.target.value = "";
        }}
      />
    </>
  );
}

function BriefStep({ form, errors, change }: StepProps) {
  const [adding, setAdding] = useState(false);
  return (
    <Panel title="Brief">
      <div className="flex flex-col gap-5">
        <TextField
          label="One-line summary"
          value={form.summary}
          error={errors.summary}
          onChange={(summary) => change({ summary })}
        />
        <TextArea
          label="Problem"
          rows={1}
          value={form.problem}
          error={errors.problem}
          onChange={(problem) => change({ problem })}
        />
        <TextArea
          label="What hostels submit"
          placeholder="One per line"
          rows={1}
          value={form.deliverables}
          error={errors.deliverables}
          onChange={(deliverables) => change({ deliverables })}
        />
      </div>
      <section className="flex flex-col gap-4">
        <h3 className="text-h5">Resources</h3>
        {form.resources.length > 0 && (
          <ul className="flex flex-col border-t border-line">
            {form.resources.map((r) => (
              <li
                key={r.id}
                className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-line py-3 md:flex-nowrap md:px-3"
              >
                <p className="min-w-0 basis-full truncate text-h5 md:basis-auto md:flex-1">{r.name}</p>
                <Tag className="md:w-[56px] md:justify-center">{r.format}</Tag>
                <span className="min-w-0 truncate text-small md:w-[120px]">
                  {r.kind === "link" && r.url
                    ? displayUrl(r.url).split("/")[0]
                    : r.sizeBytes
                      ? fmtBytes(r.sizeBytes)
                      : ""}
                </span>
                <Button
                  size="sm"
                  variant="remove"
                  icon="trash"
                  className="ml-auto"
                  onClick={() =>
                    change({
                      resources: form.resources.filter((x) => x.id !== r.id),
                    })
                  }
                >
                  Remove
                </Button>
              </li>
            ))}
          </ul>
        )}
        <div>
          <Button size="sm" icon="plus" onClick={() => setAdding(true)}>
            Add resource
          </Button>
        </div>
      </section>
      <ResourceModal
        open={adding}
        onClose={() => setAdding(false)}
        onAdd={(r) => {
          change({ resources: [...form.resources, r] });
          setAdding(false);
        }}
      />
    </Panel>
  );
}

function ResourceModal({ open, onClose, onAdd }: { open: boolean; onClose: () => void; onAdd: (r: Resource) => void }) {
  const [kind, setKind] = useState<"file" | "link">("file");
  const [file, setFile] = useState<File | null>(null);
  const [url, setUrl] = useState("");
  const [name, setName] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const reset = () => {
    setKind("file");
    setFile(null);
    setUrl("");
    setName("");
    setErrors({});
  };
  const close = () => {
    reset();
    onClose();
  };

  const submit = () => {
    const e: Record<string, string> = {};
    if (kind === "file" && !file) e.file = "Add a file";
    if (kind === "link" && !/^(https?:\/\/)?[\w-]+(\.[\w-]+)+([/?#]\S*)?$/i.test(url.trim())) e.url = "Use a full link";
    if (!name.trim()) e.name = "Add a name";
    if (Object.keys(e).length) return setErrors(e);
    onAdd(
      kind === "file"
        ? {
            id: uid("r"),
            name: name.trim(),
            kind,
            format: fileFormat(file!.name),
            sizeBytes: file!.size,
          }
        : {
            id: uid("r"),
            name: name.trim(),
            kind,
            format: "Link",
            url: url.trim(),
          },
    );
    reset();
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title="Add resource"
      actions={
        <>
          <Button onClick={close}>Cancel</Button>
          <Button variant="filled" onClick={submit}>
            Add resource
          </Button>
        </>
      }
    >
      <div>
        <Tabs
          label="Resource type"
          surface="white"
          size="md"
          value={kind}
          onChange={(k) => {
            setKind(k);
            setErrors({});
          }}
          tabs={[
            { value: "file", label: "File" },
            { value: "link", label: "Link" },
          ]}
        />
      </div>
      <div className="flex flex-col gap-5">
        {kind === "file" ? (
          file ? (
            <div className="flex items-center gap-4 rounded-md border border-line px-4 py-3">
              <p className="min-w-0 flex-1 truncate text-h5">{file.name}</p>
              <span className="text-small">{fmtBytes(file.size)}</span>
              <Button size="sm" variant="remove" onClick={() => setFile(null)}>
                Remove
              </Button>
            </div>
          ) : (
            <Dropzone
              label="Drop a file"
              multiple={false}
              error={errors.file}
              className="py-8"
              onFiles={([f]) => {
                setFile(f);
                setErrors((e) => ({ ...e, file: "" }));
                if (!name) setName(f.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "));
              }}
            />
          )
        ) : (
          <TextField
            label="Link"
            placeholder="Paste a link"
            inputMode="url"
            value={url}
            error={errors.url}
            onChange={setUrl}
          />
        )}
        <TextField label="Name" value={name} error={errors.name} onChange={setName} />
      </div>
    </Modal>
  );
}

function JudgingStep({ form, errors, change }: StepProps) {
  const [editing, setEditing] = useState<Criterion | "new" | null>(null);
  return (
    <Panel title="Judging">
      <div className="flex flex-col gap-5">
        <DateField
          label="Release"
          value={form.releaseAt}
          defaultTime={{ h: 10, min: 0 }}
          error={errors.releaseAt}
          onChange={(releaseAt) => change({ releaseAt })}
        />
        <DateField
          label="Deadline"
          value={form.deadline}
          error={errors.deadline}
          onChange={(deadline) => change({ deadline })}
        />
      </div>
      <section className="flex flex-col gap-4">
        <h3 className="text-h5">Rubric</h3>
        {form.rubric.length > 0 && (
          <List
            label="Rubric"
            columns={[
              { label: "Criterion" },
              { label: "Points", width: "md:w-[120px]" },
              { label: "Action", width: "md:w-[100px]", hideLabel: true },
            ]}
          >
            {form.rubric.map((c) => (
              <Row key={c.id}>
                <Cell>
                  <RowTitle>{c.name}</RowTitle>
                </Cell>
                <Cell width="md:w-[120px]" className="text-small">
                  {plural(c.points, "point")}
                </Cell>
                <Cell width="md:w-[100px]" align="right">
                  <Button size="sm" icon="edit" fullMobile onClick={() => setEditing(c)}>
                    Edit
                  </Button>
                </Cell>
              </Row>
            ))}
          </List>
        )}
        {errors.rubric && (
          <p className="text-small text-error" role="alert">
            {errors.rubric}
          </p>
        )}
        <div>
          <Button size="sm" icon="plus" onClick={() => setEditing("new")}>
            Add criterion
          </Button>
        </div>
      </section>
      <CriterionModal
        key={editing === null ? "closed" : editing === "new" ? "new" : editing.id}
        criterion={editing}
        onClose={() => setEditing(null)}
        onSave={(c) => {
          const exists = form.rubric.some((x) => x.id === c.id);
          change({
            rubric: exists ? form.rubric.map((x) => (x.id === c.id ? c : x)) : [...form.rubric, c],
          });
          setEditing(null);
        }}
        onRemove={(id) => {
          change({ rubric: form.rubric.filter((x) => x.id !== id) });
          setEditing(null);
        }}
      />
    </Panel>
  );
}

function CriterionModal({
  criterion,
  onClose,
  onSave,
  onRemove,
}: {
  criterion: Criterion | "new" | null;
  onClose: () => void;
  onSave: (c: Criterion) => void;
  onRemove: (id: string) => void;
}) {
  const existing = criterion && criterion !== "new" ? criterion : null;
  const [name, setName] = useState(existing?.name ?? "");
  const [description, setDescription] = useState(existing?.description ?? "");
  const [points, setPoints] = useState(existing ? String(existing.points) : "");
  const [errors, setErrors] = useState<Record<string, string>>({});

  const submit = () => {
    const e: Record<string, string> = {};
    const n = Number(points);
    if (!name.trim()) e.name = "Add a name";
    if (!points || !Number.isInteger(n) || n < 1 || n > 100) e.points = "1 to 100";
    if (Object.keys(e).length) return setErrors(e);
    onSave({
      id: existing?.id ?? uid("c"),
      name: name.trim(),
      description: description.trim(),
      points: n,
    });
  };

  return (
    <Modal
      open={criterion !== null}
      onClose={onClose}
      title={existing ? "Edit criterion" : "Add criterion"}
      actions={
        <>
          {existing && (
            <Button variant="remove" icon="trash" className="md:mr-auto" onClick={() => onRemove(existing.id)}>
              Remove
            </Button>
          )}
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="filled" onClick={submit}>
            {existing ? "Save" : "Add criterion"}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        <TextField label="Criterion" value={name} error={errors.name} onChange={setName} />
        <TextField label="What judges look for" value={description} onChange={setDescription} />
        <TextField
          label="Points"
          inputMode="numeric"
          maxLength={3}
          value={points}
          error={errors.points}
          onChange={(v) => setPoints(v.replace(/\D/g, ""))}
        />
      </div>
    </Modal>
  );
}

function ReviewStep({
  form,
  isDraft,
  errors,
  onEdit,
}: {
  form: Form;
  isDraft: boolean;
  errors: Errors;
  onEdit: (step: number) => void;
}) {
  const problems = Object.values(errors).filter(Boolean);
  const rows = [
    { label: "Basics", value: PREP_LABEL[form.prep], step: 0 },
    {
      label: "Brief",
      value: plural(form.resources.length, "resource"),
      step: 1,
    },
    { label: "Judging", value: `${rubricTotal(form)} points`, step: 2 },
  ];
  return (
    <Panel title={isDraft ? "Check before you publish" : "Check your changes"}>
      <div className="flex flex-col gap-5 rounded-lg bg-panel p-3 sm:flex-row sm:items-center sm:gap-6 sm:pr-6">
        <span className="block aspect-[3/2] w-full shrink-0 overflow-hidden rounded-md bg-inset sm:w-[200px]">
          {form.coverImage && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={form.coverImage} alt="" className="size-full object-cover" />
          )}
        </span>
        <div className="flex flex-col gap-3 px-2 pb-2 sm:p-0">
          <div className="flex flex-wrap gap-2">
            <Tag>{PREP_LABEL[form.prep]}</Tag>
            <StatusBadge tone={isDraft ? "neutral" : "info"}>{isDraft ? "Draft" : "Scheduled"}</StatusBadge>
          </div>
          <p className="text-h3">{form.title}</p>
        </div>
      </div>
      {problems.length > 0 && (
        <ul className="flex flex-col gap-1 rounded-lg bg-error-bg p-5 text-small text-error" role="alert">
          {problems.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      )}
      <ul className="flex flex-col border-t border-line">
        {rows.map((r) => (
          <li key={r.label} className="flex items-center gap-4 border-b border-line py-3 md:px-3">
            <p className="flex-1 text-h5">{r.label}</p>
            <span className="text-small md:w-[140px]">{r.value}</span>
            <Button size="sm" icon="edit" onClick={() => onEdit(r.step)}>
              Edit
            </Button>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
