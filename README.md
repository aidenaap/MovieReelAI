# MovieReelAI

Turn a 2–3 minute movie clip into vertical reels for Instagram, YouTube Shorts and Facebook. Runs locally.

Paste a video URL. MovieReelAI transcribes it, asks Claude for the 3–5 best moments, and renders each one as a 15–45 second, 1080×1920 MP4. You review, trim and reframe the clips in the browser, then upload them yourself or send them to Canva for captions.

## How it works

| Step | What happens | Tool |
| --- | --- | --- |
| 1. Ingest | Downloads the video | yt-dlp |
| 2. Analyze | Finds shot changes, extracts audio | FFmpeg |
| 3. Transcribe | Gets a timestamp for every word | faster-whisper or whisper.cpp |
| 4. Select | Picks the best moments from the transcript | Claude API |
| 5. Render | Cuts on silences, crops to 9:16, evens out loudness | FFmpeg |
| 6. Review | You edit, approve or reject each clip | Browser |
| 7. Hand off | Creates Canva designs, or lists the finished files | Canva (optional) |

Video and audio stay on your computer unless you connect Canva. Only the transcript text is sent to the Claude API.

## Requirements

- [Git](https://git-scm.com), to download the code
- [Node.js](https://nodejs.org) 22.12 or newer
- [FFmpeg](https://ffmpeg.org/download.html), including `ffprobe`
- [yt-dlp](https://github.com/yt-dlp/yt-dlp), kept up to date
- [Deno](https://deno.com), which yt-dlp needs for YouTube
- [Python](https://www.python.org) 3.9 or newer, for faster-whisper
- An [Anthropic API key](https://platform.claude.com) (usage is billed to your account)

**Windows**

```powershell
winget install Git.Git
winget install OpenJS.NodeJS.LTS
winget install Gyan.FFmpeg
winget install yt-dlp.yt-dlp
winget install DenoLand.Deno
winget install Python.Python.3.12
```

To skip installing FFmpeg and yt-dlp yourself, run `npm run setup` after `npm install`. It downloads both into `backend/bin`. Then uncomment the three `backend/bin` lines in `.env`.

**macOS** (needs [Homebrew](https://brew.sh))

```bash
brew install git node ffmpeg yt-dlp deno python
```

**Linux:** install Git, FFmpeg and Python from your package manager, and the rest from the links above. Distro packages of yt-dlp are often too old for YouTube.

Open a new terminal afterwards so the commands are found.

## Setup

**1. Get the code**

```bash
git clone https://github.com/aidenaap/MovieReelAI.git
cd MovieReelAI
npm install
```

**2. Install faster-whisper**

Windows:

```powershell
python -m venv .venv
.venv\Scripts\python -m pip install faster-whisper
```

macOS and Linux:

```bash
python3 -m venv .venv
.venv/bin/python -m pip install faster-whisper
```

**3. Create your `.env`**

```bash
cp .env.example .env
```

Open `.env` and set these two values:

```ini
ANTHROPIC_API_KEY=your-key-here
# Windows: .venv/Scripts/python.exe
PYTHON_BIN=.venv/bin/python
```

**4. Start it**

```bash
npm run dev
```

Open <http://localhost:5173>. The first job also downloads the speech model, so it takes longer.

## Usage

1. Open **New**, paste a video URL and click **Create job**.
2. When the job reaches `awaiting_review`, open it.
3. Adjust each clip, click **Save & re-render** if you changed it, then **Approve** or **Reject**.
4. Click **Finish review**.

Without Canva, the next screen lists your finished files, saved in `work/<job id>/clips/`. With Canva, see [below](#canva-optional).

**Download as-is** on the New page saves a video as MP4, MP3, 320 kbps MP3 or WAV without creating a job.

### Editor

- **Trim:** drag the white timeline handles, or use the transcript. Cuts snap to whole words.
- **Crop:** drag the preview to reframe the current shot. **Blur fill** keeps the whole frame over a blurred background.
- **Pan:** move the framing within a shot, for up to 2 seconds.

| Key | Action |
| --- | --- |
| `Space` | Play or pause |
| `←` / `→` | Move one frame |
| `Shift` + `←` / `→` | Move one second |
| `I` / `O` | Set the in or out point |

### Use a local file

The page only accepts URLs, but the API also takes a path on your computer. With the app running:

```bash
curl -X POST http://localhost:3001/api/jobs -H "Content-Type: application/json" -d '{"sourcePath": "/full/path/to/clip.mp4"}'
```

```powershell
Invoke-RestMethod http://localhost:3001/api/jobs -Method Post -ContentType "application/json" -Body '{"sourcePath": "C:/full/path/to/clip.mp4"}'
```

## Configuration

All settings live in `.env`. Relative paths start from the repo root.

| Variable | Default | Purpose |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | none | **Required.** Used to pick moments |
| `ANTHROPIC_MODEL` | `claude-sonnet-5-6` | Claude model to use |
| `PYTHON_BIN` | `python` | Python that has faster-whisper installed |
| `FFMPEG_BIN`, `FFPROBE_BIN`, `YTDLP_BIN` | found on `PATH` | Set only if they are installed elsewhere |
| `WHISPER_BIN`, `WHISPER_MODEL` | none | Set both to use whisper.cpp instead of faster-whisper |
| `SCENE_THRESHOLD` | `0.4` | Shot detection, 0–1. Lower finds more cuts |
| `CANVA_CLIENT_ID`, `CANVA_CLIENT_SECRET`, `CANVA_REDIRECT_URI` | none | Canva connection |

### Canva (optional)

1. Create an integration in the [Canva Developer Portal](https://www.canva.com/developers/).
2. Enable these scopes: `asset:read`, `asset:write`, `design:content:read`, `design:content:write`, `design:meta:read`.
3. Add this redirect URL. Use `127.0.0.1`, not `localhost`: `http://127.0.0.1:3001/api/canva/callback`
4. Put the client ID, client secret and redirect URL in `.env`, then restart the app.
5. Open <http://localhost:3001/api/canva/connect> and approve access.

Connect before you finish a review. The app then uploads each approved clip and creates a blank 1080×1920 design for it. Open the design, drag the clip in from **Uploads** and add captions. Back in the app, **Pull exports** saves the results to `output/`.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| `yt-dlp failed to start` or `ffmpeg failed to start` | Open a new terminal, or set the full path in `.env` |
| YouTube download fails or formats are missing | Update yt-dlp and check that `deno --version` works |
| `No module named 'faster_whisper'` | Point `PYTHON_BIN` at the Python in `.venv` |
| Job fails at `selectMoments` | Check `ANTHROPIC_API_KEY` and your API credit |
| `npm.ps1 cannot be loaded because running scripts is disabled` | In PowerShell, run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`, then try again |
| `Could not locate the bindings file` | Run `npm rebuild better-sqlite3` in the project folder |
| Port 3001 or 5173 is in use | Stop the other program. The app expects both ports |

Failed jobs have a **Retry** button that resumes from the step that failed.

## Development

```text
backend/     Express API, job queue, pipeline, SQLite database, tests
frontend/    React + Vite + Tailwind CSS
scripts/     PowerShell helpers for the API
work/        Files for each job (created at runtime)
output/      Finished Canva exports (created at runtime)
```

```bash
npm test                                # backend tests
npm run build --workspace=frontend      # production build of the frontend
```

## Before you use it

- **Keep it local.** The app has no login, so don't expose its ports to the internet or an untrusted network.
- **Respect copyright.** Only download and post content you have the right to use, and follow each platform's terms.

## License

[MIT](LICENSE)
