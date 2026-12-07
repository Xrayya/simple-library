import { Laptop, Moon, Sun } from "lucide-react";
import { Button } from "#/components/ui/button.tsx";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "#/components/ui/dropdown-menu.tsx";
import { useTheme } from "#/components/theme-provider.tsx";
import { cn } from "#/lib/utils.ts";

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, setTheme, resolvedTheme } = useTheme();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="secondary"
            size="icon"
            className={cn(
              "relative shadow-xs transition-all",
              "bg-zinc-100 text-zinc-900 border border-zinc-300/90 hover:bg-zinc-200 hover:border-zinc-400",
              "dark:bg-zinc-800 dark:text-zinc-100 dark:border-zinc-600/90 dark:hover:bg-zinc-700 dark:hover:border-zinc-500",
              className,
            )}
            aria-label="Toggle theme"
          >
            {resolvedTheme === "dark" ? (
              <Moon className="size-4 text-sky-400 dark:text-sky-300 transition-transform duration-200" />
            ) : (
              <Sun className="size-4 text-amber-500 transition-transform duration-200" />
            )}
            <span className="sr-only">Toggle theme</span>
          </Button>
        }
      />
      <DropdownMenuContent align="end" className="w-36">
        <DropdownMenuItem
          onClick={() => setTheme("light")}
          className={cn(
            "cursor-pointer gap-2",
            theme === "light" && "font-semibold text-foreground bg-accent/50",
          )}
        >
          <Sun className="size-4 text-amber-500" />
          <span>Light</span>
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => setTheme("dark")}
          className={cn(
            "cursor-pointer gap-2",
            theme === "dark" && "font-semibold text-foreground bg-accent/50",
          )}
        >
          <Moon className="size-4 text-sky-400 dark:text-sky-300" />
          <span>Dark</span>
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => setTheme("system")}
          className={cn(
            "cursor-pointer gap-2",
            theme === "system" && "font-semibold text-foreground bg-accent/50",
          )}
        >
          <Laptop className="size-4 text-muted-foreground" />
          <span>System</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
