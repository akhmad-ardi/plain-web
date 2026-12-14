export function BrandLogo() {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <span
        aria-hidden="true"
        className="relative inline-block size-6 shrink-0 rounded-logo bg-accent"
      >
        <span className="absolute top-1.5 left-1.25 h-3 w-0.75 rounded-[1px] bg-accent-ink" />
        <span className="absolute top-1.5 left-2.5 h-2 w-0.75 rounded-[1px] bg-accent-ink" />
        <span className="absolute top-1.5 left-3.75 h-1.25 w-0.75 rounded-[1px] bg-accent-ink" />
      </span>
      <span className="text-[20px] leading-[1.2] font-bold tracking-[-0.02em] text-ink">
        Plain
      </span>
    </div>
  );
}
