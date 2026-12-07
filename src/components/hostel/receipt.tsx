"use client";

import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { use, useEffect } from "react";
import { LinkButton } from "@/components/ui/button";
import { DoneCard } from "@/components/layout/detail-parts";
import { ErrorState, PageSkeleton } from "@/components/ui/states";
import { api } from "@/lib/api";
import { fmtDayTime, plural } from "@/lib/format";
import { useSeason } from "@/lib/hooks/queries";
import { entryState, workspaceKey } from "./workspace";

export function HostelReceipt({ params }: { params: Promise<{ psId: string }> }) {
  const { psId } = use(params);
  const router = useRouter();
  const { data: season } = useSeason();
  const {
    data: ws,
    error,
    refetch,
  } = useQuery({
    queryKey: workspaceKey(psId),
    queryFn: () => api.hostel.workspace(psId),
  });

  // Nothing submitted yet: the workspace is the right page.
  const notSubmitted = !!ws && ws.entry.status !== "submitted";
  useEffect(() => {
    if (notSubmitted) router.replace(`/hostel/${psId}`);
  }, [notSubmitted, router, psId]);

  if (error) return <ErrorState error={error} onRetry={() => refetch()} />;
  if (!ws || notSubmitted || !ws.entry.submittedAt) return <PageSkeleton />;

  const { entry, ps } = ws;
  const state = entryState(entry, ps.deadline);
  const late = state.kind === "submitted" && state.late;
  const links = [entry.prototypeUrl, entry.videoUrl].filter(Boolean).length;
  const contents = [entry.files.length && plural(entry.files.length, "file"), links && plural(links, "link")]
    .filter(Boolean)
    .join(", ");

  const rows = [
    { label: "Submitted", value: fmtDayTime(entry.submittedAt!) },
    ...(late && season
      ? [
          {
            label: "Late penalty",
            value: `−${season.latePenaltyPercent}% on points`,
          },
        ]
      : []),
    { label: "Version", value: entry.version },
    { label: "Team", value: plural(entry.team.length, "member") },
    { label: "Files", value: contents || "None" },
    ws.editable && (ps.deadline || ws.closesAt)
      ? {
          label: "Edit until",
          value: fmtDayTime(ws.lateBy === null && ps.deadline ? ps.deadline : ws.closesAt!),
        }
      : { label: "Editing", value: "Closed" },
  ];

  return (
    <DoneCard
      image={ps.coverImage}
      heading={
        <>
          Entry <em>submitted</em>
        </>
      }
      subtitle={ps.title}
      rows={rows}
      actions={
        <>
          <LinkButton href="/hostel" iconLeft="back" className="flex-1 lg:flex-none">
            Back
          </LinkButton>
          {ws.editable && (
            <LinkButton
              href={`/hostel/${psId}?step=team`}
              variant="filled"
              icon="edit"
              className="order-first flex-1 md:order-none"
            >
              Edit submission
            </LinkButton>
          )}
        </>
      }
    />
  );
}
