export const LABELS = {
  download: "Download", analyze: "Analyze", transcribe: "Transcribe", pick: "Pick moments",
  render: "Render", review: "Review", canva: "Canva", export: "Export"
};

export const displayName = (job) => job.name || job.title || "Untitled";

export const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

export function timeLeft(job) {
  const s = job.progress.etaSec;
  if (s == null) return null;
  return s > 0 ? `About ${clock(s)} left` : "Almost done";
}

// Last line of a tool's output, without terminal color codes: the part that says what broke
export function errorSummary(error) {
  const lines = cleanError(error).split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  return lines.at(-1) ?? "Unknown error";
}
export const cleanError = (error) => String(error ?? "").replace(/\u001b\[[0-9;]*m/g, "");

// One line saying what the job is doing or waiting for
export function describe(job) {
  const { current, status, results: r, filesMissing } = job.progress;
  if (status === "failed") return `Stopped at ${LABELS[current]}`;
  if (filesMissing) return "Files are missing";
  if (job.state === "queued") return "Waiting to start";
  switch (current) {
    case "download": return "Downloading the video";
    case "analyze": return "Finding shot changes and extracting audio";
    case "transcribe": return "Transcribing speech";
    case "pick": return "Claude is choosing the best moments";
    case "render":
      return r.clipsTotal
        ? `Rendering clip ${Math.min(Math.max(1, r.clipsStarted), r.clipsTotal)} of ${r.clipsTotal}`
        : "Working out where to cut";
    case "review": return r.clipsTotal ? `${plural(r.clipsTotal, "clip")} ready to review` : "Ready to review";
    case "canva":
      if (status === "active") return "Sending approved clips to Canva";
      if (job.state === "awaiting_canva_manual") return "Approved clips ready to upload to Canva";
      return r.designs ? `${plural(r.designs, "design")} in Canva` : "Handed off to Canva";
    default: return status === "done" ? "Exported" : "Pulling exports from Canva";
  }
}
