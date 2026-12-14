import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/app/providers/theme-context";
import { Switch } from "@/components/ui/switch";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export function ThemeToggleButton() {
  const { resolvedTheme, toggleTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const label = isDark ? "Aktifkan tema terang" : "Aktifkan tema gelap";

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <div className="inline-flex h-10 items-center gap-2 md:h-7">
            {isDark ? (
              <Moon className="size-3.5 text-muted" aria-hidden="true" />
            ) : (
              <Sun className="size-3.5 text-muted" aria-hidden="true" />
            )}
            <Switch
              checked={isDark}
              onCheckedChange={toggleTheme}
              aria-label={label}
            />
          </div>
        }
      />
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}
