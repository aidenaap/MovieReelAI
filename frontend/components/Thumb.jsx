import { useEffect, useState } from "react";
import Icon from "./Icon.jsx";

// The query changes once the video is downloaded, which swaps YouTube's thumbnail for a real still
export default function Thumb({ job, className = "" }) {
  const src = `/api/clips/${job.id}/thumb?v=${job.duration ?? 0}`;
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [src]);

  return broken ? (
    <div className={`flex items-center justify-center bg-zinc-800 text-zinc-500 ${className}`}>
      <Icon name="film" />
    </div>
  ) : (
    <img src={src} alt="" onError={() => setBroken(true)} className={`object-cover bg-zinc-800 ${className}`} />
  );
}
