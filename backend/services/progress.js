import fs from "node:fs";
import db from "../db/index.js";
import { artifactExists, artifactPath } from "../lib/paths.js";

// One film-strip frame per step; a step can cover several pipeline stages
const PRE = [
  { key: "download", states: ["ingesting"], stages: ["ingest"], files: ["source.mp4"] },
  { key: "analyze", states: ["extracting"], stages: ["detectShots", "extractAudio"], files: ["shots.json", "audio.wav"] },
  { key: "transcribe", states: ["transcribing"], stages: ["transcribe"], files: ["transcript.json"] },
  { key: "pick", states: ["selecting"], stages: ["selectMoments"], files: ["candidates.json"] },
  { key: "render", states: ["rendering"], stages: ["resolveTimings", "render"], files: ["cuts.json", "clips.json"] },
  { key: "review", states: ["awaiting_review"], stages: [], files: [] }
];
const POST = [
  { key: "canva", stages: ["handoffCanva"] },
  { key: "export", stages: ["finalize"] }
];
const POST_STATES = ["approved", "publishing", "awaiting_canva", "awaiting_canva_manual", "published"];

// Artifacts are re-read only when the file changes (the homepage polls every 3s)
const cache = new Map();
function readArtifact(id, name) {
  const p = artifactPath(id, name);
  let stat;
  try { stat = fs.statSync(p); } catch { cache.delete(p); return null; }
  const hit = cache.get(p);
  if (hit && hit.mtime === stat.mtimeMs && hit.size === stat.size) return hit.data;
  try {
    const data = JSON.parse(fs.readFileSync(p, "utf8"));
    cache.set(p, { mtime: stat.mtimeMs, size: stat.size, data });
    return data;
  } catch { return null; } // caught mid-write; next poll picks it up
}

function clipFiles(id) {
  try { return fs.readdirSync(artifactPath(id, "clips")).filter((f) => f.endsWith(".mp4")).length; }
  catch { return 0; }
}

// Which step the job is on, and what that step is doing
export function locate(job, { hasFile, hasCanva }) {
  const at = (key, status) => ({ key, status });
  const { state, failed_stage: failed } = job;

  if (state === "failed") {
    if (failed === "publishing") return at(hasCanva ? "export" : "canva", "failed");
    const step = [...PRE, ...POST].find((s) => s.stages.includes(failed) || s.states?.includes(failed));
    return at(step?.key ?? "download", "failed");
  }
  if (state === "queued") {
    const next = PRE.find((s) => s.files.some((f) => !hasFile(f)));
    return at(next?.key ?? "render", "active");
  }
  if (state === "awaiting_review") return at("review", "you");
  if (state === "approved") return at("canva", "active");
  if (state === "publishing") return at(hasCanva ? "export" : "canva", "active");
  if (state.startsWith("awaiting_canva")) return at("canva", "you");
  if (state === "published") return at("export", "done");
  return at(PRE.find((s) => s.states.includes(state))?.key ?? "download", "active");
}

// Typical seconds per stage, from every completed stage in past jobs
let typical = { lastId: -1, byStage: {} };
function typicalSeconds() {
  const lastId = db.prepare("SELECT MAX(id) AS id FROM job_events").get().id ?? 0;
  if (typical.lastId === lastId) return typical.byStage;
  const rows = db.prepare(`
    SELECT detail, next_state, next_at - at_s AS secs FROM (
      SELECT detail, CAST(strftime('%s', at) AS INTEGER) AS at_s,
        LEAD(state) OVER w AS next_state,
        LEAD(CAST(strftime('%s', at) AS INTEGER)) OVER w AS next_at
      FROM job_events WINDOW w AS (PARTITION BY job_id ORDER BY id)
    ) WHERE detail LIKE 'stage:%' AND next_at IS NOT NULL AND next_state <> 'failed'
  `).all();
  const groups = {};
  for (const r of rows) (groups[r.detail.slice(6)] ??= []).push(r.secs);
  const byStage = {};
  for (const [k, v] of Object.entries(groups)) {
    v.sort((a, b) => a - b);
    byStage[k] = v[Math.floor((v.length - 1) / 2)];
  }
  typical = { lastId, byStage };
  return byStage;
}

// Seconds left until review, or null when there is no history to go on
function estimate(job, key) {
  const past = typicalSeconds();
  const last = db.prepare(
    "SELECT detail, CAST(strftime('%s','now') AS INTEGER) - CAST(strftime('%s', at) AS INTEGER) AS ago FROM job_events WHERE job_id = ? ORDER BY id DESC LIMIT 1"
  ).get(job.id);
  const stage = last?.detail?.startsWith("stage:") ? last.detail.slice(6) : null;
  const from = PRE.findIndex((s) => s.key === key);
  let left = 0;
  let seenCurrent = !stage;
  for (const name of PRE.slice(from).flatMap((s) => s.stages)) {
    if (name === stage) {
      if (past[name] == null) return null;
      left += Math.max(0, past[name] - last.ago);
      seenCurrent = true;
    } else if (seenCurrent) {
      if (past[name] == null) return null;
      left += past[name];
    }
  }
  return Math.ceil(left / 5) * 5; // steps of 5s so the number doesn't jitter
}

export function progressOf(job) {
  const { id, state } = job;
  const hasCanva = artifactExists(id, "canva.json");
  const here = locate(job, { hasFile: (f) => artifactExists(id, f), hasCanva });

  const post = POST_STATES.includes(state) || POST.some((s) => s.key === here.key);
  const manual = state === "awaiting_canva_manual";
  const steps = [...PRE, ...(post ? (manual ? POST.slice(0, 1) : POST) : [])];
  const idx = steps.findIndex((s) => s.key === here.key);

  const shots = readArtifact(id, "shots.json");
  const words = readArtifact(id, "transcript.json")?.words;
  const picks = readArtifact(id, "candidates.json");
  const cuts = readArtifact(id, "cuts.json");
  const running = here.status === "active" && state !== "queued" && PRE.some((s) => s.key === here.key);

  return {
    current: here.key,
    status: here.status,
    steps: steps.map((s, i) => ({
      key: s.key,
      status: i < idx ? "done" : i === idx ? here.status : "pending"
    })),
    filesMissing: state === "awaiting_review" && !cuts,
    etaSec: running ? estimate(job, here.key) : null,
    results: {
      boundaries: shots?.boundaries ?? null,
      words: words?.length ?? null,
      snippet: words?.slice(0, 9).map((w) => w.text).join(" ") ?? null,
      moments: picks?.length ?? null,
      topHook: picks?.[0]?.hook ?? null,
      clipsTotal: cuts?.length ?? null,
      clipsStarted: clipFiles(id),
      approved: cuts?.filter((c) => c.status === "approved").length ?? null,
      designs: readArtifact(id, "canva.json")?.length ?? null
    }
  };
}

export const view = (job) => job && { ...job, progress: progressOf(job) };
