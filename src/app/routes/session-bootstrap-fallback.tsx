import { BrandLogo } from "@/components/brand-logo";
import { Skeleton } from "@/components/ui/skeleton";

export function SessionBootstrapFallback() {
  return (
    <main
      role="status"
      aria-busy="true"
      aria-label="Memeriksa sesi"
      className="flex min-h-screen items-center justify-center bg-bg px-5 py-8 text-ink"
    >
      <div className="flex w-full max-w-64 flex-col items-center gap-4">
        <BrandLogo />
        <div className="flex w-full flex-col gap-2">
          <Skeleton className="h-3.5 w-full" />
          <Skeleton className="mx-auto h-3.5 w-2/3" />
        </div>
      </div>
    </main>
  );
}
