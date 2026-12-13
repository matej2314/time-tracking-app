import type { ReactElement, ReactNode } from "react";
import { cn } from "@/lib/utils";

export type PageHeadReadout = {
  label: string;
  value: ReactNode;
};

export function PageHead({
  title,
  lead,
  readouts,
  titleClassName,
}: {
  title: string;
  lead?: string;
  readouts?: readonly PageHeadReadout[];
  titleClassName?: string;
}): ReactElement {
  const hasAside = readouts != null && readouts.length > 0;

  return (
    <header
      className="border-b border-border bg-card px-[clamp(1rem,3vw,2.2rem)] pt-6 pb-5"
      data-testid="page-head"
    >
      <div
        className={cn(
          "mx-auto grid w-full max-w-[var(--measure)] items-start gap-x-6 gap-y-1",
          hasAside
            ? "grid-cols-[minmax(0,1fr)_auto] [grid-template-areas:'title_aside'_'lead_.']"
            : "grid-cols-1",
        )}
      >
        <h1
          className={cn(
            "font-heading text-[1.6rem] font-semibold tracking-tight",
            hasAside && "[grid-area:title]",
            titleClassName,
          )}
        >
          {title}
        </h1>
        {hasAside ? (
          <dl
            className="flex gap-6 [grid-area:aside]"
            data-testid="page-head-readouts"
          >
            {readouts.map((item) => (
              <div key={item.label}>
                <dt className="text-[0.68rem] tracking-[0.12em] text-muted-foreground uppercase">
                  {item.label}
                </dt>
                <dd className="font-heading mt-0.5 text-[1.1rem] tabular-nums">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        ) : null}
        {lead != null && lead !== "" ? (
          <p
            className={cn(
              "m-0 max-w-[62ch] text-[0.92rem] text-muted-foreground",
              hasAside && "[grid-area:lead]",
            )}
          >
            {lead}
          </p>
        ) : null}
      </div>
    </header>
  );
}
