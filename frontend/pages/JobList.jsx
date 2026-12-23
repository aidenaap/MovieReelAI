import { useEffect, useRef, useState } from "react";
import { api } from "../api/client.js";
import Icon from "../components/Icon.jsx";
import MiniStrip from "../components/MiniStrip.jsx";
import Thumb from "../components/Thumb.jsx";
import { clock, describe, displayName, errorSummary, timeLeft } from "../api/steps.js";

const GROUPS = [
  ["Needs you", (p) => p.status === "you" || p.status === "failed"],
  ["Running", (p) => p.status === "active"],
  ["Done", (p) => p.status === "done"]
];

function NameCell({ job, onSave }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState("");
  const cancelled = useRef(false);

  const start = () => { cancelled.current = false; setValue(displayName(job)); setEditing(true); };
  const commit = () => {
    setEditing(false);
    const next = value.trim();
    if (!cancelled.current && next !== displayName(job)) onSave(next);
  };

  return editing ? (
    <input
      autoFocus
      aria-label="Job name"
      value={value}
      onFocus={(e) => e.target.select()}
      onChange={(e) => setValue(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.target.blur();
        if (e.key === "Escape") { cancelled.current = true; e.target.blur(); }
      }}
      className="w-full rounded-md bg-zinc-950 border border-zinc-600 px-2 py-0.5 font-medium focus:outline-none focus:border-emerald-500"
    />
  ) : (
    <button onClick={start} title="Click to rename"
      className="block max-w-full truncate rounded-md px-2 py-0.5 -ml-2 text-left font-medium hover:bg-zinc-800">
      {displayName(job)}
    </button>
  );
}

function RowMenu({ job, onRemove }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const close = (e) => { if (e.key === "Escape" || (e.type === "mousedown" && !ref.current?.contains(e.target))) setOpen(false); };
    window.addEventListener("mousedown", close);
    window.addEventListener("keydown", close);
    return () => { window.removeEventListener("mousedown", close); window.removeEventListener("keydown", close); };
  }, [open]);

  const item = "block w-full px-3 py-2 text-left text-sm hover:bg-zinc-800";
  return (
    <div ref={ref} className="relative shrink-0">
      <button onClick={() => setOpen((o) => !o)} aria-label={`More for ${displayName(job)}`} aria-expanded={open}
        className="rounded-md p-1.5 text-zinc-500 hover:text-zinc-100 hover:bg-zinc-800">
        <Icon name="more" />
      </button>
      {open && (
        <div className="absolute right-0 top-full z-20 mt-1 w-40 overflow-hidden rounded-lg border border-zinc-700 bg-zinc-900 shadow-xl shadow-black/50">
          {job.source_type === "url" && (
            <a href={job.source} target="_blank" rel="noreferrer" onClick={() => setOpen(false)} className={item}>
              Open source ↗
            </a>
          )}
          <button onClick={() => { setOpen(false); onRemove(); }} className={`${item} text-red-400`}>Delete job</button>
        </div>
      )}
    </div>
  );
}

function Action({ job, onRetry }) {
  const { status, current, filesMissing } = job.progress;
  const base = "shrink-0 w-24 rounded-lg px-3 py-1.5 text-center text-sm font-medium";
  const quiet = `${base} border border-zinc-700 hover:border-zinc-500 hover:bg-zinc-800`;
  const href = `#/jobs/${job.id}`;

  if (status === "failed") return <button onClick={onRetry} className={quiet}>Retry</button>;
  if (filesMissing) return <a href={href} className={quiet}>Fix</a>;
  if (current === "review") return <a href={href} className={`${base} bg-amber-400 text-amber-950 hover:bg-amber-300`}>Review</a>;
  return <a href={href} className={quiet}>{status === "active" ? "Watch" : "Open"}</a>;
}

function JobRow({ job, onRename, onRemove, onRetry }) {
  const failed = job.progress.status === "failed";
  const left = timeLeft(job);
  return (
    <li className="flex items-center gap-4 rounded-xl border border-zinc-800 bg-zinc-900 p-3 hover:border-zinc-700">
      <a href={`#/jobs/${job.id}`} aria-label={`Open ${displayName(job)}`}
        className="relative shrink-0 w-36 aspect-video overflow-hidden rounded-md">
        <Thumb job={job} className="w-full h-full" />
        {job.duration && (
          <span className="absolute right-1 bottom-1 rounded bg-zinc-950 px-1 text-[11px]">{clock(job.duration)}</span>
        )}
      </a>
      <div className="flex-1 min-w-0">
        <NameCell job={job} onSave={onRename} />
        <p className={`mt-0.5 truncate text-sm ${failed ? "text-red-400" : "text-zinc-400"}`}
          title={failed ? errorSummary(job.error) : undefined}>
          {describe(job)}{left && ` · ${left}`}
        </p>
        <MiniStrip progress={job.progress} className="mt-2.5 max-w-60" />
      </div>
      <Action job={job} onRetry={onRetry} />
      <RowMenu job={job} onRemove={onRemove} />
    </li>
  );
}

function QuickCreate() {
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    if (!url.trim()) return setError("Paste a video link first.");
    setBusy(true); setError(null);
    try { window.location.hash = `#/jobs/${(await api.create(url.trim())).id}`; }
    catch (err) { setError(err.message); setBusy(false); }
  };

  return (
    <form onSubmit={submit} className="mb-8">
      <div className="flex gap-2">
        <input value={url} onChange={(e) => { setUrl(e.target.value); setError(null); }}
          aria-label="Video link" placeholder="Paste a video link to start a job"
          className="flex-1 min-w-0 rounded-lg bg-zinc-900 border border-zinc-700 px-3 py-2 text-sm focus:outline-none focus:border-zinc-500" />
        <button disabled={busy}
          className="rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 px-5 py-2 text-sm font-medium">
          {busy ? "Creating…" : "Create"}
        </button>
      </div>
      {error && <p className="mt-2 text-sm text-red-400">{error}</p>}
    </form>
  );
}

export default function JobList() {
  const [jobs, setJobs] = useState(null);
  const [error, setError] = useState(null);

  const load = () => api.jobs().then(setJobs).catch(() => {});
  useEffect(() => {
    load();
    const t = setInterval(load, 3000);
    return () => clearInterval(t);
  }, []);

  const act = async (fn) => {
    setError(null);
    try { await fn(); } catch (err) { setError(err.message); }
    load();
  };
  const remove = (job) => {
    if (window.confirm(`Delete "${displayName(job)}" and all its files?`)) act(() => api.remove(job.id));
  };
  const rename = (job, name) => {
    setJobs((js) => js.map((j) => (j.id === job.id ? { ...j, name } : j)));
    act(() => api.rename(job.id, name));
  };

  return (
    <div className="max-w-4xl mx-auto">
      <QuickCreate />
      {error && <p className="mb-3 text-sm text-red-400">{error}</p>}

      {GROUPS.map(([label, match]) => {
        const group = (jobs ?? []).filter((j) => match(j.progress));
        return group.length > 0 && (
          <section key={label} className="mb-8">
            <h2 className="mb-2 text-sm text-zinc-400">{label} <span className="text-zinc-600">{group.length}</span></h2>
            <ul className="space-y-2">
              {group.map((j) => (
                <JobRow key={j.id} job={j}
                  onRename={(name) => rename(j, name)}
                  onRemove={() => remove(j)}
                  onRetry={() => act(() => api.retry(j.id))} />
              ))}
            </ul>
          </section>
        );
      })}

      {jobs?.length === 0 && (
        <p className="rounded-xl border border-dashed border-zinc-800 px-4 py-12 text-center text-zinc-500">
          No jobs yet. Paste a link above to make your first clips.
        </p>
      )}
    </div>
  );
}
