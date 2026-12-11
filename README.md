# kids-science-video

End-to-end Agent Skill for producing **1.5–3 minute (90–180s) 1080P children's science explainer videos** (default target: ages 3–6) using **LibTV (`libtv-cli`) + `Seed Audio 1.5` + `Lib Image 2.6 Pro` + `MAGI-2` audio-driven lip-sync + FFmpeg**.

## Core Workflow (7 Stages · 3 Phases · 2 Human Gates)

1. **Phase I — Edutainment 2.0 Storyboard & Fact-Checking (0 AI Credits)**
   - Authoritative science fact-checking (`fact-check.md`, zero kids'-book myths)
   - **Edutainment 2.0 Story-Quest Structure** (NO classroom lecturing): `Funny Comedy Mishap (0–8s) → 3s IP Roll Call → Personified Sprite Adventure + 1 Screen-Participation Game → Clapping Action Rhyme → Fixed IP Sign-Off + Trademark Circular Iris-Out Wink ("叮~")`
   - Tiered shot length (`rhythm 2–3.5s` / `dialogue 3–5s` / `mechanism 5–8s` / `interactive 4–6s`) packed into `10–30s` `MAGI-2` multi-shot packs
   - **Human Gate 1**: Script & fact approval before spending credits
2. **Phase II — Series Character & Voice Masters**
   - Includes locked Pixar-style 3D storybook recurring hosts in `series/`:
     - **小豆芽** (`series/host-xiaodouya.png`, `series/voice-xiaodouya.wav`)
     - **云朵博士** (`series/guide-yunduo.png`, `series/voice-yunduo.wav`)
   - Reuse directly across episodes via `libtv upload` for 100% consistent visual + vocal IP identity
3. **Phase III — Audio-First Lip-Sync Production & Final MP4 Assembly**
   - **`Seed Audio 1.5` (`modeType=audio2audio`)** voiceover cloning + mandatory audition
   - `scripts/generate-voiceover.mjs` calibrates exact pack timings and auto-builds pre-mixed `vo/pack-XX-vo.wav`
   - **`MAGI-2` (`modeType=mixed2video`, `1080p`)** receives both visual refs (`首帧` + character masters) AND `vo/pack-XX-vo.wav` for native audio-driven lip-sync
   - `scripts/inspect-clips.py` generates contact sheets for visual QA
   - `scripts/assemble-video.mjs` mixes studio voiceovers + `Mureka V8` BGM vocal ducking (`sidechaincompress`) + large rounded Chinese subtitles (`YouYuan`) into `1920x1080` H.264 `+faststart` MP4 + `final.srt`

## Repository Layout

```text
SKILL.md                         # Skill instructions & workflow specification
series/
  series-bible.json              # Recurring hosts, IP rituals, & Seed Audio 1.5 voice config
  host-xiaodouya.png             # Locked 2K master sheet (小豆芽)
  guide-yunduo.png               # Locked 2K master sheet (云朵博士)
  voice-xiaodouya.wav            # Locked Seed Audio 1.5 voice master (小豆芽)
  voice-yunduo.wav               # Locked Seed Audio 1.5 voice master (云朵博士)
references/
  age-3-6-guide.md               # Ages 3-6 pedagogy, tiered pacing, & IP rituals
  fact-check-rubric.md           # Hard-gate science verification rubric
  storyboard-schema.md           # Multi-shot pack storyboard.json schema
  qa-checklist.md                # Pre-delivery visual, voice, lip-sync & subtitle QA
scripts/
  init-episode.mjs               # Initialize clean episode workspace
  export-script-review.mjs       # Persist complete plan.md + formatted script-review.md for Gate 1
  generate-voiceover.mjs         # Calibrate timing & pre-mix pack WAVs for MAGI-2 lip-sync
  inspect-clips.py               # OpenCV contact-sheet generator for clip QA
  assemble-video.mjs             # Final 1080P MP4 assembler with Iris-Out wink ding, BGM ducking & ASS subtitles
```

## Installation (Global Agent Skill)

Copy or clone this repository into your agent's global or workspace skills directory (e.g., `~/.gemini/antigravity/skills/kids-science-video` or `<workspace>/.agents/skills/kids-science-video`).

### Prerequisites
- Node.js >= 20
- FFmpeg (on `PATH` or via `FFMPEG_PATH`)
- Python 3 + `opencv-python` (for `inspect-clips.py`)
- [LibTV CLI](https://www.liblib.tv/) (`libtv`) logged in
