# ReelSync

A responsive, mobile-first creator studio web app that lets creators recreate viral Instagram Reels and TikToks using their own gallery photos synced to exact beat-map cut timestamps.

## Features
- **Input & Trending Templates:** Paste an Instagram Reel / TikTok link or upload a reference `.mp4` video to analyze its cut rhythm, or pick from 5 pre-loaded beat-map presets (6 to 16 cuts).
- **Cut & Beat-Map Timeline:** Proportional visual timeline showing exact slot durations (`0.0s–0.4s`, etc.), beat drops, optional text overlay markers, and a live scrubbable playhead.
- **Photo Gallery Swapper:** Batch multi-photo upload, per-slot drag-and-drop or mobile tap-to-upload, automatic 9:16 center-crop, slot drag/tap reordering, and per-slot on-screen text overlay editor.
- **Live 9:16 Studio Preview & Export:** Beat-synced vertical video player with subtle Ken Burns zoom toggle, Web Audio API synthesized beat playback, and client-side `Canvas + MediaRecorder` export (`reelExporter.js`, structured for `ffmpeg.wasm` MP4 transcoding).

## Tech Stack
- React + Vite
- Tailwind CSS v4
- Lucide React Icons
- Web Audio API & HTML5 Canvas `MediaRecorder`

## Local Development
```bash
npm install
npm run dev
```
