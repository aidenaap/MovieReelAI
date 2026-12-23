import test from "node:test";
import assert from "node:assert/strict";
import { locate } from "../services/progress.js";
import { youtubeId } from "../services/meta.js";

const at = (state, failed_stage = null, files = [], hasCanva = false) =>
  Object.values(locate({ state, failed_stage }, { hasFile: (f) => files.includes(f), hasCanva })).join(":");

test("running states map to their step", () => {
  assert.equal(at("ingesting"), "download:active");
  assert.equal(at("extracting"), "analyze:active");
  assert.equal(at("rendering"), "render:active");
});

test("queued jobs point at the first unfinished step", () => {
  assert.equal(at("queued"), "download:active");
  assert.equal(at("queued", null, ["source.mp4", "shots.json", "audio.wav"]), "transcribe:active");
});

test("failures land on the step that broke, by stage or by interrupted state", () => {
  assert.equal(at("failed", "transcribe"), "transcribe:failed");
  assert.equal(at("failed", "resolveTimings"), "render:failed");
  assert.equal(at("failed", "selecting"), "pick:failed");
  assert.equal(at("failed", "handoffCanva"), "canva:failed");
  assert.equal(at("failed", "publishing", [], true), "export:failed");
});

test("states after rendering", () => {
  assert.equal(at("awaiting_review"), "review:you");
  assert.equal(at("publishing"), "canva:active");
  assert.equal(at("publishing", null, [], true), "export:active");
  assert.equal(at("awaiting_canva_manual"), "canva:you");
  assert.equal(at("published"), "export:done");
});

test("youtube ids come from every common link shape", () => {
  for (const u of ["https://www.youtube.com/watch?v=mTnG6A-5t0U&t=3", "https://youtu.be/mTnG6A-5t0U?si=x",
    "https://m.youtube.com/shorts/mTnG6A-5t0U"]) assert.equal(youtubeId(u), "mTnG6A-5t0U");
  assert.equal(youtubeId("https://vimeo.com/12345678901"), null);
  assert.equal(youtubeId("C:\\clips\\a.mp4"), null);
});
