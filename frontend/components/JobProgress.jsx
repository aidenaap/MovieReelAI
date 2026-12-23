import FilmStrip from "./FilmStrip.jsx";
import { cleanError, describe, displayName, errorSummary, timeLeft } from "../api/steps.js";

const btn = "rounded-lg bg-zinc-800 hover:bg-zinc-700 px-4 py-2 text-sm";

// Film strip plus one panel: what is happening now, or what needs fixing
export default function JobProgress({ job, onRetry, error, children }) {
  const { status, filesMissing, results: r } = job.progress;
  const running = status === "active";
  // Rendering is the only step with a real count so far; the rest get a moving bar
  const pct = job.state === "rendering" && r.clipsTotal
    ? (Math.max(0, r.clipsStarted - 1) / r.clipsTotal) * 100 : null;

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-baseline justify-between gap-4 mb-4">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold truncate">{displayName(job)}</h1>
          <p className="text-xs text-zinc-500 font-mono">{job.id}</p>
        </div>
        {running && <p className="shrink-0 text-sm text-zinc-400">{timeLeft(job)}</p>}
      </div>

      <FilmStrip job={job} />

      {children ?? (
        <div className={`mt-5 rounded-xl border p-4 ${
          status === "failed" ? "border-red-900 bg-red-950/30" : "border-zinc-800 bg-zinc-900"}`}>
          <p className="font-medium" aria-live="polite">{describe(job)}</p>

          {running && (
            <div className="mt-3 h-1.5 rounded-full bg-zinc-800 overflow-hidden">
              <div className={`h-full rounded-full bg-sky-400 ${pct == null ? "w-1/4 bar-slide" : "transition-all"}`}
                style={pct == null ? undefined : { width: `${Math.max(4, pct)}%` }} />
            </div>
          )}

          {status === "failed" && (
            <>
              <p className="mt-1 text-sm text-red-300 break-words">{errorSummary(job.error)}</p>
              <details className="mt-2 text-xs text-zinc-400">
                <summary className="cursor-pointer hover:text-zinc-200">Show full error</summary>
                <pre className="mt-2 max-h-60 overflow-auto whitespace-pre-wrap break-words">{cleanError(job.error)}</pre>
              </details>
              <button onClick={onRetry} className={`mt-4 ${btn}`}>Retry this step</button>
            </>
          )}

          {filesMissing && (
            <>
              <p className="mt-1 text-sm text-amber-300 break-words">
                Nothing found in work/{job.id}. Restore that folder, or rebuild the clips from the source video.
              </p>
              <button onClick={onRetry} className={`mt-4 ${btn}`}>Rebuild from source</button>
            </>
          )}
          {error && <p className="mt-3 text-sm text-red-400">{error}</p>}
        </div>
      )}
    </div>
  );
}
