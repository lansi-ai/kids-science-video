---
name: kids-science-video
description: >-
  Use when creating 1.5 to 3 minute children's science explainer videos (default target: ages 3-6)
  from topic selection, fact research, fact-checking, outline, screenplay/storyboard, character design,
  prompts, independent voiceover, MAGI-2 video generation via libtv-cli, to final FFmpeg-assembled MP4 delivery.
---

# Kids Science Video Production Workflow (Ages 3-6 · MAGI-2 · Independent VO)

End-to-end 7-stage orchestrator delivering a polished **1.5–3 minute (90–180s) 1080P MP4** children's science video. Uses **3 phases + 2 mandatory human gates** to enforce zero science errors and zero wasted generation credits, while allowing flexible entry at any stage.

## 0. Flexible Entry & Pre-Flight Confirmation

Before starting, confirm only what is unspecified (use `ask_question` or concise bullets):
1. **Entry point**: Full 7-stage run from a topic idea, OR jump straight into Stage 4/5/6/7 if the user already has an outline, script, or voiceover.
2. **Target duration**: `70s` (compact), `90s` (standard 1.5 min), `120s` (2 min), or `180s` (3 min) — all follow the 5-act structure (`钩子 5s -> 提问 5s -> 对话科普 35-135s -> 顺口溜 15-20s -> 互动 10-15s`).
3. **Visual style & recurring host**: e.g., soft 3D Pixar-like storybook, warm hand-painted gouache picture book, or soft clay stop-motion; recurring friendly child/animal host.
4. **Voiceover & BGM source**: **LibTV native audio (`libtv node -t audio`, default)** — **`Seed Audio 1.5`** (first lock 1 reference voice node per character via `text2audio` and **audition via `read_file`**, then generate all shots with `modeType=audio2audio --left <voice-ref>` for 100% consistent timbre), plus optional `Mureka V8` (`scene=Music`, `instrumental=1`) BGM. Also supports user-supplied `custom` MP3/WAV files.
5. **Subtitles & BGM**: Hard-burned kid-friendly large rounded Chinese subtitles (`on` by default) + optional gentle BGM file with automatic vocal ducking.

Initialize a clean episode workspace with:
```sh
node .agents/skills/kids-science-video/scripts/init-episode.mjs <episode-slug> --title "<Episode Title>" --duration 120 --out <dir>
```

---

## Phase I: Content, Fact-Checking & Storyboard (0 AI Credits)

1. **Topic confirmation**: Lock single clear curiosity question suitable for ages 3–6 (see [references/age-3-6-guide.md](./references/age-3-6-guide.md)). Record decisions in `brief.md`.
2. **Research**: Use web search against authoritative sources (science museums, encyclopedias, university/astronomy/biology outreach) to gather accurate core facts.
3. **Independent fact-check (HARD GATE)**: Write `fact-check.md` following [references/fact-check-rubric.md](./references/fact-check-rubric.md). Every claim must list its source, common kids'-book myths avoided, and verify that child-friendly analogies never teach false science.
4. **Outline & screenplay -> `storyboard.json`**:
   - **5-Act + IP Ritual Golden Structure**: `钩子 4s -> 3秒招牌亮相（小豆芽 & 云朵博士报家门）-> 提问 4s -> 对话科普 35–135s (双角色分工：小豆芽天真猜错/发问 + 云朵博士魔法实验解惑) -> 顺口溜 15–20s -> 互动 & 固定片尾 IP 口号 10–15s`（具体台词模板见 [series/series-bible.json](./series/series-bible.json) 的 `ipRituals`）。
   - **Tiered Shot Pacing (ages 3–6, NO rigid uniform 2–3s cut rule)**:
     - Rhythm / hook / rhyme / reaction shots: `2–3.5s`
     - Dialogue Q&A shots: `3–5s`
     - Core science mechanism / transformation shots: `5–8s` (let preschoolers see full cause-and-effect)
     - Interactive closing pause shots: `4–6s`
   - **MAGI-2 Multi-Shot Packing (`10–30s` per clip, recommended `15–25s`)**: Group consecutive same-scene shots into `packs[]` inside `storyboard.json` so a 90s episode needs only `4–5` `MAGI-2` calls while keeping rich 2–8s internal shot rhythm. See [references/storyboard-schema.md](./references/storyboard-schema.md).

> **🚦 HUMAN GATE 1 (Mandatory)**: Present `fact-check.md` summary and the shot-by-shot narration script (`storyboard.json`) to the user. **Do NOT generate images or videos until the user approves the facts and script.**

---

## Phase II: Series Character Lock & Prompt Sheet (Minimal Credits)

5. **Series character & style sheet (`series/series-bible.json`)**:
   - Check [series/series-bible.json](./series/series-bible.json) first: if locked series host images (`series/host-xiaodouya.png`, `series/guide-yunduo.png`) already exist and the user wants the recurring series hosts, **reuse them directly** via `libtv upload` instead of re-generating faces!
   - Only on Episode 1 (or when adding a new guest character): create a dedicated LibTV canvas via `libtv-cli` (`libtv project create "<Episode>"`), generate character sheets with `Lib Image 2.6 Pro` (`ratio=16:9`, `resolution=2K`, `quality=high`), download via `libtv download --watermark false`, inspect visually with `read_file`, and save approved masters into `series/`.
6. **Shot-level prompt finalization**:
   - Populate `imagePrompt` and `videoPrompt` for every shot in `storyboard.json`, referencing the locked character/style sheet explicitly for `MAGI-2` (`modeType=mixed2video`) consistency.

> **🚦 HUMAN GATE 2 (Mandatory)**: Show the downloaded character/style anchor image(s) to the user for approval before batch-generating 12–20 video shots.

---

## Phase III: Audio-First Production & Final MP4 Assembly

7A. **Generate & audition independent voiceover FIRST (`Seed Audio 1.5` Voice-Locked -> Pre-Mixed Pack Audio)**:
- Check [series/series-bible.json](./series/series-bible.json) for locked series voice masters (`series/voice-xiaodouya.wav`, `series/voice-yunduo.wav`) and upload them to the episode canvas via `libtv upload` (or generate new `Seed Audio 1.5` `text2audio` reference voices for new characters and **MANDATORY: audition via `read_file` before batch generation** — never use `Minimax-speech-2.8-turbo` via CLI without auditioning, as its voice selection may fall back to male).
- Generate every shot's voiceover via **`Seed Audio 1.5`** with `modeType=audio2audio --left <voice-ref>` so timbre stays 100% consistent across all shots, plus an optional instrumental BGM node (`Mureka V8`, `scene=Music`, `instrumental=1`).
- Download all shot audio files (`libtv download --watermark false`) into `<dir>/vo/shot-XX.wav` (and optional `<dir>/vo/bgm.mp3`), then calibrate pack timing AND auto-build pre-mixed pack voiceover WAVs (`vo/pack-XX-vo.wav`):
```sh
node .agents/skills/kids-science-video/scripts/generate-voiceover.mjs --storyboard <dir>/storyboard.json --provider custom
```
- Measures exact audio durations, writes `inPackStartSec`–`inPackEndSec`, `magiDurationSec` (`4–30`), `timecodedBeats`, and exports **`vo/pack-XX-vo.wav`** (`pack.packAudioPath`) for direct audio-driven lip-sync in `MAGI-2`!

7B. **Generate audio-driven lip-synced multi-shot packs via `libtv-cli` (`Lib Image 2.6 Pro` + `MAGI-2`) & inspect**:
- For each pack (`10–30s`, recommended `15–25s`) in `storyboard.json`:
  - Generate pack opening keyframe image (`Lib Image 2.6 Pro`, `modeType=image2image`, `--left <host> --left <guide>`).
  - **Upload the pack's pre-mixed voiceover (`vo/pack-XX-vo.wav`) into LibTV (`libtv upload`) as `配音包-pack-XX`**.
  - Embed the calibrated `timecodedBeats` AND lip-sync instruction (`严格跟随参考音频中的人声对话节奏与停顿，让说话角色自然精准对口型`) into the `MAGI-2` `videoPrompt`, and generate `1080p` `16:9` multi-shot video with **both visual AND audio references**:
    `--set "model=MAGI-2" --set "modeType=mixed2video" --set "ratio=16:9" --set "resolution=1080p" --set "duration=<magiDurationSec>" --left "首帧-pack-XX" --left <host> --left <guide> --left "配音包-pack-XX"`
  - Download pack clips into `<dir>/clips/pack-XX.mp4` and run contact-sheet QA:
    ```sh
    python .agents/skills/kids-science-video/scripts/inspect-clips.py <dir>/clips --out <dir>/qa-sheets --step 1.5
    ```
  - Re-generate only failed/glitched packs (verify character consistency, natural lip-sync, zero baked-in garbled text, smooth transitions).

7C. **Final FFmpeg assembly (video + studio independent VO + optional BGM ducking + subtitles)**:
```sh
node .agents/skills/kids-science-video/scripts/assemble-video.mjs --storyboard <dir>/storyboard.json --out <dir>/final.mp4 [--bgm <bgm.mp3>]
```
- Replaces raw video audio with the clean studio `Seed Audio 1.5` voiceovers, supports optional per-shot exact cut alignment (`vStartSec` / `vEndSec` if any pack drifted slightly), applies automatic BGM vocal ducking (`sidechaincompress`), generates `final.srt`, and burns clean kid-friendly `YouYuan` Chinese subtitles into the final `1920x1080` H.264 `+faststart` MP4.
- **MANDATORY Final QA**: Extract 10s of mixed audio + 2 subtitle frames from `final.mp4` and inspect via `read_file` before delivery.

8. **Final delivery QA**: Verify against [references/qa-checklist.md](./references/qa-checklist.md) and deliver `final.mp4`, `final.srt`, `fact-check.md`, and the LibTV canvas URL.

## Reference files
- Ages 3–6 pedagogy, pacing & visual rules: [references/age-3-6-guide.md](./references/age-3-6-guide.md)
- Science fact-checking rubric: [references/fact-check-rubric.md](./references/fact-check-rubric.md)
- `storyboard.json` schema & `MAGI-2` prompt templates: [references/storyboard-schema.md](./references/storyboard-schema.md)
- Final MP4 delivery QA checklist: [references/qa-checklist.md](./references/qa-checklist.md)
