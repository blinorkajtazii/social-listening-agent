import { MAX_AGE_DAYS } from "@/lib/filters";
import type { SourceReport } from "@/lib/types";

/** One line per source, so a partial outage is visible instead of silently missing results. */
export function SourceStatus({ sources }: { sources: SourceReport[] }) {
  return (
    <ul className="flex flex-col gap-1 text-xs">
      {sources.map((source) =>
        source.status === "ok" ? (
          <li key={source.source} className="text-slate-500">
            {source.label}: {source.count} {source.count === 1 ? "post" : "posts"}
            {source.filtered > 0 &&
              ` (${source.filtered} hidden: adult content, duplicates, or older than ${MAX_AGE_DAYS} days)`}
          </li>
        ) : (
          <li key={source.source} role="alert" className="rounded-md bg-amber-50 px-2 py-1 text-amber-900">
            {source.label} failed: {source.message}
          </li>
        ),
      )}
    </ul>
  );
}
