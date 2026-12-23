import crypto from "node:crypto";
import { Jobs } from "../db/index.js";
import { saveTitle } from "../services/meta.js";

export function enqueue(source, sourceType = "url") {
  const id = crypto.randomBytes(6).toString("hex");
  const job = Jobs.create(id, source, sourceType);
  saveTitle(job); // runs in the background; the name appears a moment later
  return job;
}