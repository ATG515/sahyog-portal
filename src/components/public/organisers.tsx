"use client";

import { Instagram, Mail } from "@/components/ui/icons";
import { ErrorState, Skeleton } from "@/components/ui/states";
import { useOrganisers } from "@/lib/hooks/queries";
import { Lines } from "@/components/motion/lines";

function joinCodes(codes: string[]) {
  if (codes.length <= 1) return codes.join("");
  return `${codes.slice(0, -1).join(", ")} and ${codes[codes.length - 1]}`;
}

export function OrganisersView() {
  const { data, error, refetch } = useOrganisers();

  return (
    <div className="bg-surface px-4 pt-10 pb-20 md:px-[141px] md:pt-20 md:pb-[120px]">
      <div className="mx-auto flex max-w-[1158px] flex-col gap-20 md:gap-[120px]">
        {error ? (
          <ErrorState error={error} onRetry={() => refetch()} />
        ) : !data ? (
          <Skeleton className="h-[440px] w-full" />
        ) : (
          <>
            <section className="flex flex-col gap-6">
              <Lines as="h2" className="text-h3">
                Core team
              </Lines>
              <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {data.core.map((p) => (
                  <li
                    key={p.id}
                    data-reveal="up"
                    className="flex flex-col gap-4 rounded-[16px] bg-page px-3 pt-3 pb-5 md:px-4 md:pt-4 md:pb-6"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.photo} alt="" className="h-[180px] w-full rounded-md object-cover md:h-[280px]" />
                    <div className="flex flex-col gap-1.5">
                      <p className="text-h4">{p.name}</p>
                      <p className="text-small">
                        {p.role}
                        <br />
                        <a href={`mailto:${p.email}`} className="break-all underline-offset-4 hover:underline">
                          {p.email}
                        </a>
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            <section className="flex flex-col gap-6">
              <Lines as="h2" className="text-h3">
                Clubs
              </Lines>
              <ul className="grid gap-3 lg:grid-cols-2">
                {data.clubs.map((c) => (
                  <li
                    key={c.id}
                    data-reveal="up"
                    className="flex items-center gap-4 rounded-[16px] bg-page p-4 md:gap-6 md:p-6"
                  >
                    <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-panel text-h5 md:size-[72px]">
                      {c.shortName.length > 4
                        ? c.shortName
                            .split(" ")
                            .map((w) => w[0])
                            .join("")
                        : c.shortName}
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col gap-2">
                      <p className="text-h4">{c.shortName}</p>
                      <p className="text-small">
                        {c.description}
                        {c.psCodes.length > 0 && (
                          <>
                            <br />
                            Sets {joinCodes(c.psCodes)}
                          </>
                        )}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
                      {c.instagram && (
                        <a
                          href={c.instagram}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={`${c.name} on Instagram`}
                          className="flex size-9 items-center justify-center rounded-full border border-ink hover:bg-tint"
                        >
                          <Instagram size={20} />
                        </a>
                      )}
                      <a
                        href={`mailto:${c.email}`}
                        aria-label={`Email ${c.name}`}
                        className="flex size-9 items-center justify-center rounded-full border border-ink hover:bg-tint"
                      >
                        <Mail size={20} />
                      </a>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
