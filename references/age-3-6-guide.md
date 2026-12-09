# Ages 3-6 Early Science Video Guidelines

## 1. Five-Act Golden Structure (Scalable 70s–180s)

Keep the proven 5-act emotional curve and scale the middle **Dialogue Science** act to match the requested runtime:

| Version | Hook (钩子) | Question (提问) | Dialogue Science (对话科普) | Rhyme (顺口溜) | Interactive (互动) | Total |
|---|---|---|---|---|---|---|
| **70s 精炼版** | 5s | 5s | 35s (1–2 轮问答) | 15s | 10s | **70s** |
| **90s 标准版** | 5s | 5s | 55s (2 轮递进发现) | 15s | 10s | **90s** |
| **120s 进阶版** | 5s | 5s | 80s (3 轮递进发现) | 15s | 15s | **120s** |
| **180s 深度版** | 5s | 5s | 135s (3 大探索场景) | 20s | 15s | **180s** |

### IP Rituals (Baked into Every Episode)
- **3-Second Signature Roll Call** (right after the 4s Hook, never before):
  - 小豆芽 (`host`): 「我是爱问为什么的小豆芽！」
  - 云朵博士 (`guide`): 「我是会变魔法的云朵博士！」
- **Role Division**: 小豆芽 always asks curious questions / guesses cute misconceptions / reacts with wonder; 云朵博士 always conjures magical visual experiments and explains gently.
- **Fixed Closing IP Sign-Off**: 「跟着小豆芽和云朵博士，每天懂一个小秘密，我们下期见，拜拜！」

## 2. Tiered Shot Length Rule (NO Uniform 2–3s Hard Cut!)

Preschoolers (ages 3–6) need **1.5–2.5s** just to recognize a new scene. Never force a uniform 2–3s cut across the whole episode; match shot length to cognitive load:

| Shot Type (`shotType`) | Recommended Length | Best Used In | Purpose |
|---|---|---|---|
| **`rhythm`（节奏镜）** | `2.0–3.5s` | 钩子 5s、顺口溜 15s、惊讶/大笑反应 | Grab attention, match rhyming beats |
| **`dialogue`（对话镜）** | `3.0–5.0s` | 双角色一问一答、过渡反应 | Deliver 1 complete kid sentence + reaction beat |
| **`mechanism`（原理镜）** | `5.0–8.0s` | 核心物理/生物变化过程 | Show full cause-and-effect (A -> B) without jarring cuts |
| **`interactive`（互动镜）** | `4.0–6.0s` | 结尾提问、挥手再见 | Give kids breathing room to think and answer aloud |

## 3. MAGI-2 Multi-Shot Packing (`10–30s` per Clip)

`MAGI-2` natively generates **up to 30s** multi-shot clips with strong multi-character consistency:
- Pack consecutive same-scene shots into **`10–25s` packs** (up to `30s` max for unbroken continuity).
- A 90s episode typically needs only **4–5 `MAGI-2` calls** (e.g., Pack 1 `10s` Hook+Question, Pack 2 `25s` Dialogue Part 1, Pack 3 `25s` Dialogue Part 2, Pack 4 `25s` Rhyme+Interactive) — cutting credit cost dramatically while eliminating lighting/character jumps!
- Always run **independent voiceover first** (`generate-voiceover.mjs`) so every shot's exact `inPackStartSec`–`inPackEndSec` is written into the `MAGI-2` prompt before video generation.

## 4. Language, Safety & Subtitle Rules
- **Pacing**: `2.8–3.2` Chinese characters/sec (including natural pauses). Short clauses (`<= 14` chars).
- **Concrete analogies**: Explain invisible concepts via tangible objects (soap bubbles, rainbow prism, sponge, umbrella) without teaching false science.
- **Emotional safety**: Bright, warm, reassuring. Zero jump scares, dark horror lighting, violence, strobe flashes, or unsafe DIY imitations.
- **Bottom 15% safe zone & zero AI text**: Always forbid baked-in text in prompts (`严禁画面中出现任何文字、字母、数字或水印`); burn crisp rounded Chinese subtitles (`YouYuan`, `<= 14` chars/line) in FFmpeg post-production.
