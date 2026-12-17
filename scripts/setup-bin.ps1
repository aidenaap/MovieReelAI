$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$bin = Join-Path $PSScriptRoot '..\backend\bin'
New-Item -ItemType Directory -Force $bin | Out-Null

Invoke-WebRequest 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe' -OutFile "$bin\yt-dlp.exe"

$zip = Join-Path $env:TEMP 'ffmpeg.zip'
$tmp = Join-Path $env:TEMP 'ffmpeg-extract'
Invoke-WebRequest 'https://www.gyan.dev/ffmpeg/builds/ffmpeg-release-essentials.zip' -OutFile $zip
Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue
Expand-Archive $zip $tmp
Get-ChildItem $tmp -Recurse -Include ffmpeg.exe, ffprobe.exe | Copy-Item -Destination $bin -Force
Remove-Item $zip, $tmp -Recurse -Force

& "$bin\yt-dlp.exe" --version
& "$bin\ffmpeg.exe" -version | Select-Object -First 1