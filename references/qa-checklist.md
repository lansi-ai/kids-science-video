# Final MP4 Delivery QA Checklist (Ages 3-6 Kids Science)

Run through every item before handing `final.mp4` to the user:

1. **Science Accuracy**: Every spoken sentence matches `fact-check.md` (`VERIFIED`), with zero accidental jargon or misleading analogies.
2. **Duration & Pacing**: Total duration falls cleanly within the requested window (`90–180s`), with smooth ~0.5–0.7s breathing pauses between shots (never rushed, never dead air > 1.5s).
3. **Voice Timbre, Audio-Visual Sync & Lip-Sync**:
   - **Voice audition gate**: Every character's voice reference (`Seed Audio 1.5` `audio2audio`) is actually auditioned via `read_file` before batch generation (no accidental gender/age mismatch).
   - **Audio-driven lip-sync**: Each `MAGI-2` pack receives its pre-mixed `vo/pack-XX-vo.wav` as a `--left` audio reference so close-up speaking characters lip-sync naturally to the final dialogue.
   - Zero clipped speech endings, zero scene-cut drift, and BGM vocal ducking keeps narration clearly dominant over music.
4. **Visual Consistency & Cleanliness**:
   - Inspect `qa-sheets/` contact sheets across all shots: recurring host keeps consistent face/clothing, zero garbled AI text/watermarks, zero deformed hands/objects, zero harsh black bars or strobe flashes.
5. **Edutainment Engagement & Trademark Iris-Out Ending**:
   - Opening has a funny visual hook/mishap (no dry classroom lecturing); science concepts are acted out by personified cute sprites with at least 1 screen-participation prompt and playful onomatopoeia.
   - Final `2.4s` closes with the trademark **Circular Iris-Out** framing 小豆芽's cheeky wink at avatar-circle size + crisp **`叮~` (`series/sfx-ding.wav`)** chime before snapping to black.
6. **Subtitle Readability**:
   - Large, rounded, high-contrast Chinese subtitles positioned in the bottom safe zone (<= 14 chars per line), matching spoken narration verbatim, and `final.srt` exported alongside `final.mp4`.
7. **Technical Playback**:
   - `1920x1080`, `25fps` or `30fps`, H.264 `yuv420p`, AAC `48kHz` stereo, `+faststart` enabled (instant playback on mobile, WeChat, Bilibili, Douyin, Xiaohongshu).
