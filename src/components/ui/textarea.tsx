import * as React from "react";
import { cn } from "cn";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-16 w-full rounded-card border border-line bg-surface px-3.5 py-2.5 text-[15px] leading-[1.5] text-ink transition-colors outline-none placeholder:text-muted focus-visible:border-accent disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-pri-high",
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
