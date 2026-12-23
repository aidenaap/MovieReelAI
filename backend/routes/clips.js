import { Router } from "express";
import fs from "node:fs";
import { Jobs } from "../db/index.js";
import { artifactPath } from "../lib/paths.js";
import { ah } from "../lib/asyncHandler.js";
import { ensureThumb, youtubeId } from "../services/meta.js";

const router = Router();

function streamFile(req, res, file) {
  if (!fs.existsSync(file)) return res.status(404).json({ error: "not found" });
  const { size } = fs.statSync(file);
  const range = req.headers.range;
  if (range) {
    const [s, e] = range.replace("bytes=", "").split("-");
    const start = parseInt(s, 10);
    const end = e ? parseInt(e, 10) : size - 1;
    res.writeHead(206, {
      "Content-Range": `bytes ${start}-${end}/${size}`,
      "Accept-Ranges": "bytes",
      "Content-Length": end - start + 1,
      "Content-Type": "video/mp4"
    });
    fs.createReadStream(file, { start, end }).pipe(res);
  } else {
    res.writeHead(200, { "Content-Length": size, "Content-Type": "video/mp4" });
    fs.createReadStream(file).pipe(res);
  }
}

router.get("/:jobId/source", (req, res) =>
  streamFile(req, res, artifactPath(req.params.jobId, "source.mp4"))
);

// Still from the video; before it is downloaded (or if it is gone), YouTube's own thumbnail
router.get("/:jobId/thumb", ah(async (req, res) => {
  const job = Jobs.get(req.params.jobId);
  if (!job) return res.status(404).json({ error: "not found" });
  res.setHeader("Cache-Control", "no-cache");
  const file = await ensureThumb(job.id, job.duration).catch(() => null);
  if (file) return res.sendFile(file, { dotfiles: "allow" });
  const yt = youtubeId(job.source);
  if (yt) return res.redirect(`https://i.ytimg.com/vi/${yt}/mqdefault.jpg`);
  res.status(404).json({ error: "no preview" });
}));

router.get("/:jobId/:n", (req, res) =>
  streamFile(req, res, artifactPath(req.params.jobId, `clips/${parseInt(req.params.n, 10)}.mp4`))
);

export default router;