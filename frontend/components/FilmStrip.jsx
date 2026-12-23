import Icon from "./Icon.jsx";
import Thumb from "./Thumb.jsx";
import { LABELS, clock, plural } from "../api/steps.js";

const FRAME = {
  done: "border border-emerald-800 bg-emerald-950 text-emerald-200",
  active: "border-2 border-sky-400 bg-sky-950 text-sky-100",
  you: "border-2 border-amber-400 bg-amber-950 text-amber-200",
  failed: "border-2 border-red-500 bg-red-950 text-red-200",
  pending: "border border-dashed border-zinc-700 text-zinc-600"
};

// Shot changes drawn where they happen in the video
function Shots({ boundaries, duration }) {
  if (!duration || !boundaries.length) return <Icon name="analyze" />;
  return (
    <span className="relative block w-4/5 h-6 rounded-sm bg-emerald-900">
      {boundaries.map((b, i) => (
        <span key={i} className="absolute inset-y-0 w-px bg-emerald-300"
          style={{ left: `${Math.min(100, (b / duration) * 100)}%` }} />
      ))}
    </span>
  );
}

function Clips({ total, finished }) {
  return (
    <span className="flex gap-1">
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={`w-3.5 h-6 rounded-sm border ${
          i < finished ? "bg-emerald-600 border-emerald-500" : "border-sky-700"}`} />
      ))}
    </span>
  );
}

// What a frame shows once its step has produced something
function Contents({ step, job }) {
  const r = job.progress.results;
  const done = step.status === "done";
  const icon = <Icon name={step.key} />;

  if (step.key === "download" && done) {
    return (
      <>
        <Thumb job={job} className="absolute inset-0 w-full h-full" />
        {job.duration && (
          <span className="absolute right-1 bottom-1 rounded bg-zinc-950 px-1 text-[11px] text-zinc-100">
            {clock(job.duration)}
          </span>
        )}
      </>
    );
  }
  if (step.key === "analyze" && done && r.boundaries) {
    return (
      <>
        <Shots boundaries={r.boundaries} duration={job.duration} />
        <span>{plural(r.boundaries.length + 1, "shot")}</span>
      </>
    );
  }
  if (step.key === "transcribe" && done && r.words) {
    return (
      <>
        <span className="line-clamp-2 px-1.5 text-[11px] leading-tight italic text-emerald-300">{r.snippet}…</span>
        <span>{plural(r.words, "word")}</span>
      </>
    );
  }
  if (step.key === "pick" && done && r.moments) return <>{icon}<span>{plural(r.moments, "moment")}</span></>;
  if (step.key === "render" && r.clipsTotal && (done || step.status === "active")) {
    return (
      <>
        <Clips total={r.clipsTotal} finished={done ? r.clipsTotal : Math.max(0, r.clipsStarted - 1)} />
        <span>{plural(r.clipsTotal, "clip")}</span>
      </>
    );
  }
  if (step.key === "review" && done && r.approved) return <>{icon}<span>{r.approved} approved</span></>;
  if (step.key === "canva" && r.designs && (done || step.status === "you")) {
    return <>{icon}<span>{plural(r.designs, job.state === "awaiting_canva_manual" ? "file" : "design")}</span></>;
  }
  if (step.status === "failed") return <><Icon name="alert" /><span>Stopped</span></>;
  if (step.status === "you") return <>{icon}<span>Your turn</span></>;
  return icon;
}

const SAY = { done: "done", active: "in progress", you: "waiting for you", failed: "failed", pending: "upcoming" };

export default function FilmStrip({ job }) {
  const { steps, results } = job.progress;
  return (
    <div className="overflow-x-auto">
      <ol className="flex gap-1.5 min-w-[640px] py-2 border-y-[7px] border-dotted border-zinc-800">
        {steps.map((s) => (
          <li key={s.key} className="flex-1 min-w-0"
            aria-label={`${LABELS[s.key]}: ${SAY[s.status]}`}
            title={s.key === "pick" && results.topHook ? `Top pick: ${results.topHook}` : undefined}>
            <div className={`relative h-24 rounded overflow-hidden flex flex-col items-center justify-center gap-1.5 text-center text-xs ${
              FRAME[s.status]} ${s.status === "active" ? "motion-safe:animate-pulse" : ""}`}>
              <Contents step={s} job={job} />
            </div>
            <p className={`mt-2 flex items-center justify-center gap-1 text-xs ${
              ["pending", "done"].includes(s.status) ? "text-zinc-400" : "text-zinc-100 font-medium"}`}>
              {s.status === "done" && <Icon name="check" className="w-3.5 h-3.5 text-emerald-400" />}
              {LABELS[s.key]}
            </p>
          </li>
        ))}
      </ol>
    </div>
  );
}
