import { LABELS } from "../api/steps.js";

const COLOR = {
  done: "bg-emerald-500",
  active: "bg-sky-400 motion-safe:animate-pulse",
  you: "bg-amber-400",
  failed: "bg-red-400",
  pending: "bg-zinc-700"
};

export default function MiniStrip({ progress, className = "" }) {
  const done = progress.steps.filter((s) => s.status === "done").length;
  return (
    <div role="img" aria-label={`${done} of ${progress.steps.length} steps done`} className={`flex gap-1 ${className}`}>
      {progress.steps.map((s) => (
        <span key={s.key} title={LABELS[s.key]} className={`h-1 flex-1 rounded-full ${COLOR[s.status]}`} />
      ))}
    </div>
  );
}
