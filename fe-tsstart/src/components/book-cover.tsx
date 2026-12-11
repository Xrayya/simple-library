import { useState } from "react";
import { BookOpen } from "lucide-react";
import { cn } from "#/lib/utils.ts";

interface BookCoverProps {
  title: string;
  author?: string;
  category?: string;
  coverUrl?: string | null;
  className?: string;
  size?: "sm" | "md" | "lg";
}

const PALETTES = [
  {
    bg: "from-emerald-800 to-teal-950 text-emerald-100 border-emerald-700/40",
    spine: "border-l-white/25",
    accent: "text-emerald-300",
  },
  {
    bg: "from-sky-800 to-indigo-950 text-sky-100 border-sky-700/40",
    spine: "border-l-white/25",
    accent: "text-sky-300",
  },
  {
    bg: "from-amber-800 to-stone-900 text-amber-100 border-amber-700/40",
    spine: "border-l-white/25",
    accent: "text-amber-300",
  },
  {
    bg: "from-rose-800 to-red-950 text-rose-100 border-rose-700/40",
    spine: "border-l-white/25",
    accent: "text-rose-300",
  },
  {
    bg: "from-purple-800 to-slate-950 text-purple-100 border-purple-700/40",
    spine: "border-l-white/25",
    accent: "text-purple-300",
  },
  {
    bg: "from-teal-800 to-cyan-950 text-teal-100 border-teal-700/40",
    spine: "border-l-white/25",
    accent: "text-teal-300",
  },
];

function getPalette(title: string) {
  let hash = 0;
  for (let i = 0; i < title.length; i++) {
    hash = (hash << 5) - hash + title.charCodeAt(i);
    hash |= 0;
  }
  return PALETTES[Math.abs(hash) % PALETTES.length];
}

const SIZE_CLASSES = {
  sm: "h-12 w-8 text-[8px]",
  md: "h-16 w-12 text-[9px]",
  lg: "h-48 w-32 text-xs",
};

export function BookCover({
  title,
  author,
  category,
  coverUrl,
  className,
  size = "sm",
}: BookCoverProps) {
  const [imgError, setImgError] = useState(false);

  const hasValidCover = Boolean(
    coverUrl && coverUrl.trim() !== "" && !imgError,
  );
  const palette = getPalette(title);
  const sizeClass = SIZE_CLASSES[size];

  if (hasValidCover && coverUrl) {
    return (
      <img
        src={coverUrl}
        alt={title}
        onError={() => setImgError(true)}
        className={cn(
          "rounded object-cover shadow-sm border border-border/40 shrink-0 select-none",
          sizeClass,
          className,
        )}
      />
    );
  }

  return (
    <div
      title={`${title}${author ? ` by ${author}` : ""}`}
      className={cn(
        "relative flex flex-col justify-between rounded bg-gradient-to-br p-1.5 shadow-sm border select-none shrink-0 overflow-hidden",
        "border-l-[3px]",
        palette.bg,
        palette.spine,
        sizeClass,
        className,
      )}
    >
      {/* Decorative Book Spine Shadow Line */}
      <div className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-black/20" />

      {/* Top Section: Category or Icon */}
      <div className="flex items-center justify-between gap-1">
        <BookOpen
          className={cn(
            palette.accent,
            size === "sm" ? "size-3" : size === "md" ? "size-3.5" : "size-5",
          )}
        />
        {size === "lg" && category ? (
          <span className="text-[10px] font-medium tracking-wide uppercase opacity-75 truncate max-w-[80px]">
            {category}
          </span>
        ) : null}
      </div>

      {/* Center/Bottom Section: Title & Author for larger sizes */}
      {size === "lg" ? (
        <div className="flex flex-col gap-1 z-10">
          <p className="font-semibold leading-tight line-clamp-3 text-sm drop-shadow-xs">
            {title}
          </p>
          {author ? (
            <p className="text-[11px] opacity-80 truncate">{author}</p>
          ) : null}
        </div>
      ) : size === "md" ? (
        <div className="z-10">
          <p className="font-medium leading-none line-clamp-2 drop-shadow-xs">
            {title}
          </p>
        </div>
      ) : (
        <div className="z-10 text-right opacity-75 font-mono text-[7px] leading-none truncate">
          {title.slice(0, 3).toUpperCase()}
        </div>
      )}
    </div>
  );
}
