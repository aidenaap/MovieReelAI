import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import "../lib/env.js";
import { ROOT } from "../lib/paths.js";

const hasEnv = fs.existsSync(path.join(ROOT, ".env"));

test("env file sets ANTHROPIC_API_KEY", { skip: !hasEnv && "no .env yet" }, () => {
  assert.ok(process.env.ANTHROPIC_API_KEY, "ANTHROPIC_API_KEY is empty in .env");
});

test("configured binaries exist on disk", () => {
  for (const key of ["YTDLP_BIN", "FFMPEG_BIN", "WHISPER_BIN", "WHISPER_MODEL"]) {
    const v = process.env[key];
    if (!v || !/[\\/]/.test(v)) continue; // PATH-resolved names skipped
    assert.ok(fs.existsSync(path.resolve(ROOT, v)), `${key} points at missing file: ${v}`);
  }
});