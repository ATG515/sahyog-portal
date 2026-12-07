"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Greeting } from "@/components/layout/app-shell";
import { HostelStatusBadge } from "@/components/public/ps-status";
import { Tag } from "@/components/ui/badges";
import { Button, LinkButton } from "@/components/ui/button";
import { Cell, List, Row, RowTitle, Thumb } from "@/components/ui/list";
import { ErrorState, FormError, Skeleton } from "@/components/ui/states";
import { Panel } from "@/components/ui/cards";
import { useToast } from "@/components/ui/toast";
import { api, type HostelPSRow } from "@/lib/api";
import { PREP_LABEL } from "@/lib/domain";
import { fmtDay } from "@/lib/format";
import { useSession } from "@/lib/hooks/session";

function RowAction({ row }: { row: HostelPSRow }) {
  const qc = useQueryClient();
  const toast = useToast();
  const register = useMutation({
    mutationFn: () => api.hostel.register(row.ps.id),
    onSuccess: () => {
      toast(`Registered for ${row.ps.title}`);
      qc.invalidateQueries({ queryKey: ["hostel"] });
      qc.invalidateQueries({ queryKey: ["public"] });
    },
  });
  const href = `/hostel/${row.ps.id}`;
  switch (row.state.kind) {
    case "not_registered":
      return (
        <div className="flex flex-col items-stretch gap-2 md:items-end">
          <Button size="sm" variant="filled" fullMobile loading={register.isPending} onClick={() => register.mutate()}>
            Register
          </Button>
          <FormError error={register.error} />
        </div>
      );
    case "registered":
      return (
        <LinkButton href={href} size="sm" icon="arrow" fullMobile>
          Submit
        </LinkButton>
      );
    case "draft":
      return (
        <LinkButton href={href} size="sm" icon="arrow" fullMobile>
          Continue
        </LinkButton>
      );
    case "submitted":
      return (
        <LinkButton href={`${href}/receipt`} size="sm" icon="arrow" fullMobile>
          View receipt
        </LinkButton>
      );
    default:
      return null;
  }
}

export function HostelDashboard() {
  const { data: session } = useSession();
  const { data, error, refetch } = useQuery({
    queryKey: ["hostel", "dashboard"],
    queryFn: () => api.hostel.dashboard(),
  });

  return (
    <div className="flex flex-col gap-10 md:gap-12">
      <Greeting name={session?.greetingName ?? ""} />
      {error ? (
        <ErrorState error={error} onRetry={() => refetch()} />
      ) : (
        <Panel title="Your problem statements">
          {!data ? (
            <Skeleton className="h-[360px]" />
          ) : (
            <List
              label="Your problem statements"
              columns={[
                { label: "Problem statement" },
                { label: "Prep", width: "md:w-[110px]" },
                { label: "Due", width: "md:w-[166px]" },
                { label: "Status", width: "md:w-[150px]" },
                { label: "Action", width: "md:w-[150px]", hideLabel: true },
              ]}
            >
              {data.map((row) => (
                <Row key={row.ps.id}>
                  <Cell className="flex items-center gap-4">
                    <Thumb src={row.ps.coverImage} />
                    <RowTitle>{row.ps.title}</RowTitle>
                  </Cell>
                  <Cell width="md:w-[110px]" className="flex flex-wrap items-center gap-2">
                    <Tag>{PREP_LABEL[row.ps.prep]}</Tag>
                    <span className="md:hidden">
                      <HostelStatusBadge state={row.state} />
                    </span>
                  </Cell>
                  <Cell
                    width="md:w-[166px]"
                    className="text-small"
                    mobileLabel={row.state.kind === "coming_soon" ? undefined : "Due"}
                  >
                    {row.state.kind === "coming_soon"
                      ? `Opens ${fmtDay(row.state.opensAt)}`
                      : row.deadline
                        ? fmtDay(row.deadline)
                        : "To be set"}
                  </Cell>
                  <Cell width="md:w-[150px]" className="hidden md:block">
                    <HostelStatusBadge state={row.state} />
                  </Cell>
                  <Cell width="md:w-[150px]" align="right">
                    <RowAction row={row} />
                  </Cell>
                </Row>
              ))}
            </List>
          )}
        </Panel>
      )}
    </div>
  );
}
