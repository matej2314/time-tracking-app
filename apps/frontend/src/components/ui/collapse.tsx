import type { ReactElement, ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Height animation via CSS grid rows — no extra Collapsible package. */
export function Collapse({
  open,
  children,
  className,
}: {
  open: boolean;
  children: ReactNode;
  className?: string;
}): ReactElement {
  return (
    <div
      className={cn(
        "grid transition-[grid-template-rows] duration-200 ease-out",
        open ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
      )}
      aria-hidden={!open}
    >
      <div className="min-h-0 overflow-hidden">
        <div
          className={cn(
            "transition-opacity duration-200 ease-out",
            open ? "opacity-100" : "opacity-0",
            className,
          )}
        >
          {children}
        </div>
      </div>
    </div>
  );
}
