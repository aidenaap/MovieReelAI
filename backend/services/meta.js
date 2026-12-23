import fs from "node:fs";
import path from "node:path";
import { Jobs } from "../db/index.js";
import { artifactExists, artifactPath } from "../lib/paths.js";
import { run } from "../lib/exec.js";
import { FFMPEG, probeDuration } from "./ffmpeg.js";
import { logger } from "../lib/logger.js";

const log = logger("meta");

export function youtubeId(source) {
  let u;
  try { u = new URL(source); } catch { return null; }
  const host = u.hostname.replace(/^(www|m|music)\./, "");
  const id = host === "youtu.be" ? u.pathname.slice(1).split("/")[0]
    : host === "youtube.com" ? u.searchParams.get("v") ?? u.pathname.match(/^\/(?:shorts|embed|live)\/([^/]+)/)?.[1]
    : null;
  return /^[\w-]{11}$/.test(id ?? "") ? id : null;
}

// Best effort: a missing title or length never fails a job
export async function saveTitle(job) {
  try {
    let title = null;
    if (job.source_type === "path") title = path.parse(job.source).name;
    else {
      const id = youtubeId(job.source);
      if (!id) return;
      const watch = encodeURIComponent(`https://www.youtube.com/watch?v=${id}`);
      const res = await fetch(`https://www.youtube.com/oembed?format=json&url=${watch}`, {
        signal: AbortSignal.timeout(8000)
      });
      if (!res.ok) return;
      title = (await res.json()).title;
    }
    if (title) Jobs.setMeta(job.id, { title: String(title).slice(0, 200) });
  } catch (err) { log.warn(`${job.id} no title: ${err.message}`); }
}

export async function saveDuration(jobId) {
  try {
    const duration = await probeDuration(artifactPath(jobId, "source.mp4"));
    if (duration > 0) Jobs.setMeta(jobId, { duration });
  } catch (err) { log.warn(`${jobId} no duration: ${err.message}`); }
}

// Fills in jobs created before titles and lengths were stored
export async function backfillMeta() {
  for (const job of Jobs.list()) {
    if (!job.title) await saveTitle(job);
    if (!job.duration && artifactExists(job.id, "source.mp4")) await saveDuration(job.id);
  }
}

// One still per job, made on first request and shared by simultaneous requests
const making = new Map();
export function ensureThumb(jobId, duration) {
  const out = artifactPath(jobId, "thumb.jpg");
  if (fs.existsSync(out)) return Promise.resolve(out);
  if (!artifactExists(jobId, "source.mp4")) return Promise.resolve(null);
  if (!making.has(jobId)) {
    const tmp = artifactPath(jobId, "thumb.tmp.jpg");
    making.set(jobId, run(FFMPEG, [
      "-y", "-ss", ((duration || 0) * 0.2).toFixed(2), "-i", artifactPath(jobId, "source.mp4"),
      "-vf", "thumbnail=60,scale=640:-2", "-frames:v", "1", "-q:v", "4", tmp
    ]).then(() => { fs.renameSync(tmp, out); return out; })
      .finally(() => making.delete(jobId)));
  }
  return making.get(jobId);
}
