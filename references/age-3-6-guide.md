# Ages 3-6 Early Science Video Guidelines

## 1. Five-Act Golden Structure (Scalable 70s–180s)

Keep the proven 5-act emotional curve and scale the middle **Dialogue Science** act to match the requested runtime:

| Version | Hook (钩子) | Question (提问) | Dialogue Science (对话科普) | Rhyme (顺口溜) | Interactive (互动) | Total |
|---|---|---|---|---|---|---|
| **70s 精炼版** | 5s | 5s | 35s (1–2 轮问答) | 15s | 10s | **70s** |
| **90s 标准版** | 5s | 5s | 55s (2 轮递进发现) | 15s | 10s | **90s** |
| **120s 进阶版** | 5s | 5s | 80s (3 轮递进发现) | 15s | 15s | **120s** |
| **180s 深度版** | 5s | 5s | 135s (3 大探索场景) | 20s | 15s | **180s** |

### IP Rituals & Edutainment 2.0 Rules (Baked into Every Episode)
- **NO Classroom Lecturing**: Never have 云朵博士 explain abstract physics for 30+ seconds straight. Cap 云朵博士 to **<= 2 short lines at a time**; turn every concept into **living personified cartoon sprites** acting out a funny adventure!
- **Act Out the Comedy Mishap First (`0–8s`)**: Let 小豆芽's silly guess happen on screen as a funny visual gag (getting splashed, turning 云朵博士 into a silly color, big sneeze "阿嚏!") before transitioning to the science quest.
- **3-Second Signature Roll Call** (right after the funny hook, never before):
  - 小豆芽 (`host`): 「我是爱问为什么的小豆芽！」
  - 云朵博士 (`guide`): 「我是会变魔法的云朵博士！」
- **1 Mandatory Screen-Participation Game**: Around the middle of the episode, ask kids to help physically (`小朋友快帮我数 3、2、1！` / `对着屏幕用力吹一口气！呼——！`), with rich playful onomatopoeia (`咕噜咕噜、咚、噗噗、阿嚏、咻——`).
- **Fixed Closing IP Sign-Off + Trademark Iris-Out Wink (`叮~`)**:
  - Sign-off: 「跟着小豆芽和云朵博士，每天懂一个小秘密，我们下期见，拜拜！」
  - Final `2.4s`: Centered close-up of 小豆芽 doing a **cheeky wink (`调皮眨眼`)** as a classic cartoon **Circular Iris-Out** shrinks to avatar-circle size, holds with a crisp **`叮~` (`series/sfx-ding.wav`)**, and snaps to black!
- **High-Retention Ages 3–6 Topic Priority**: Prefer tangible, hilarious body/food/animal/daily topics (`为什么肚子饿了会咕噜咕噜叫？`, `为什么人会放屁？`, `为什么切洋葱会流眼泪？`, `为什么大象的鼻子那么长？`, `为什么云朵飘在天上不会掉下来？`) over abstract optics/physics.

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
