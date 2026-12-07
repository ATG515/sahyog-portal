"use client";

import { Accordion } from "@/components/ui/accordion";
import { ArrowUpRight } from "@/components/ui/icons";
import { ErrorState, Skeleton } from "@/components/ui/states";
import { cn } from "@/lib/cn";
import { useArchive } from "@/lib/hooks/queries";
import { Lines } from "@/components/motion/lines";

export function ResultsView() {
  const { data, error, refetch } = useArchive();

  return (
    <div className="bg-surface px-4 pt-10 pb-20 md:px-[141px] md:pt-20 md:pb-[120px]">
      <div className="mx-auto flex max-w-[1158px] flex-col gap-20 md:gap-[120px]">
        {error ? (
          <ErrorState error={error} onRetry={() => refetch()} />
        ) : !data ? (
          <Skeleton className="h-[600px] w-full" />
        ) : (
          <>
            <section className="flex flex-col gap-6 md:gap-8">
              <Lines as="h2" className="text-h3">
                Overall standings
              </Lines>
              <table className="w-full border-collapse text-small">
                <thead>
                  <tr className="border-b border-ink text-left">
                    <th scope="col" className="px-4 py-3 font-normal">
                      Hostel
                    </th>
                    <th scope="col" className="hidden py-3 font-normal md:table-cell md:w-[200px]">
                      Problems entered
                    </th>
                    <th scope="col" className="hidden py-3 font-normal md:table-cell md:w-[174px]">
                      Best finish
                    </th>
                    <th scope="col" className="px-4 py-3 text-right font-normal md:w-[166px] md:px-0 md:text-left">
                      Points
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.standings.map((s) => (
                    <tr key={s.rank} data-reveal="up" className={cn("border-b border-ink", s.rank === 1 && "bg-panel")}>
                      <td className="px-4 py-3">
                        <span className="mr-3 inline-block min-w-4 tabular-nums">{s.rank}</span>
                        {s.hostel}
                        <span className="mt-0.5 block pl-7 text-caption md:hidden">{s.bestFinish}</span>
                      </td>
                      <td className="hidden py-3 text-caption md:table-cell">{s.problemsEntered}</td>
                      <td className="hidden py-3 text-caption md:table-cell">{s.bestFinish}</td>
                      <td className="px-4 py-3 text-right text-caption md:px-0 md:text-left">{s.points}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <section className="flex flex-col gap-6 md:gap-8">
              <Lines as="h2" className="text-h3">
                Results by problem statement
              </Lines>
              <Accordion
                items={data.byProblem.map((p) => ({
                  question: p.title,
                  meta: `${p.club} · ${p.prep}`,
                  answer: (
                    <div className="flex flex-col gap-6">
                      <ol className="flex flex-col gap-0.5 text-small">
                        {p.podium.map((h, i) => (
                          <li key={h.hostel}>
                            <span className="mr-3">{i + 1}</span>
                            {h.hostel} · {h.points}
                          </li>
                        ))}
                      </ol>
                      <a
                        href={p.winningEntryUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 self-start text-small underline-offset-4 hover:underline"
                      >
                        See the winning entry <ArrowUpRight size={14} />
                      </a>
                    </div>
                  ),
                }))}
              />
            </section>
          </>
        )}
      </div>
    </div>
  );
}
