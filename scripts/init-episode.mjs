#!/usr/bin/env node
/**
 * Initialize a 3-6 kids science video episode workspace using the 5-Act Golden Structure
 * and MAGI-2 Multi-Shot Pack (`packs[]` -> `shots[]`) schema.
 *
 * Usage:
 *   node init-episode.mjs <slug> --title "为什么天空是蓝色的？" [--duration 90] [--out ./episodes]
 */

import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

function parseArgs(argv) {
  const opts = { slug: null, title: null, duration: 90, out: '.', force: false, help: false }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    const next = () => {
      if (i + 1 >= argv.length) throw new Error(`Missing value for ${a}`)
      return argv[++i]
    }
    if (a === '--help' || a === '-h') opts.help = true
    else if (a === '--title') opts.title = next()
    else if (a === '--duration') opts.duration = Number(next())
    else if (a === '--out' || a === '-o') opts.out = next()
    else if (a === '--force') opts.force = true
    else if (!a.startsWith('-') && !opts.slug) opts.slug = a
    else throw new Error(`Unknown argument: ${a}`)
  }
  return opts
}

function main() {
  const opts = parseArgs(process.argv.slice(2))
  if (opts.help || !opts.slug) {
    console.log(`init-episode.mjs — Scaffold a 5-Act Kids Science Episode (MAGI-2 Multi-Shot Packs)

Usage:
  node init-episode.mjs <slug> --title "选题标题" [--duration 90] [--out <parent-dir>] [--force]
`)
    if (!opts.help) process.exit(1)
    return
  }
  if (!/^[a-z0-9][a-z0-9-]{1,50}$/.test(opts.slug)) {
    throw new Error(`Invalid slug "${opts.slug}". Use lowercase letters, digits, and hyphens.`)
  }
  if (!Number.isFinite(opts.duration) || opts.duration < 60 || opts.duration > 240) {
    throw new Error('--duration must be between 60 and 240 seconds (typical: 70, 90, 120, 180).')
  }

  const title = opts.title ?? opts.slug
  const dir = resolve(opts.out, opts.slug)
  if (existsSync(dir) && !opts.force) {
    throw new Error(`Episode directory already exists: ${dir} (pass --force to overwrite)`)
  }

  for (const sub of ['characters', 'keyframes', 'vo', 'clips', 'qa-sheets']) {
    mkdirSync(join(dir, sub), { recursive: true })
  }

  const wordBudgetMin = Math.round(opts.duration * 2.8)
  const wordBudgetMax = Math.round(opts.duration * 3.2)
  const dialogueSec = Math.max(35, opts.duration - 35)

  writeFileSync(
    join(dir, 'brief.md'),
    `# 选题简报：${title}

- **集数标识**：\`${opts.slug}\`
- **目标受众**：3–6 岁启蒙儿童（亲子共看友好）
- **目标时长**：${opts.duration} 秒（口播预算 ${wordBudgetMin}–${wordBudgetMax} 字）
- **五段黄金结构**：钩子 5s → 提问 5s → 对话科普 ${dialogueSec}s → 顺口溜 15s → 互动 10s
- **分级镜长规则**：节奏镜 2–3.5s · 对话镜 3–5s · 原理演示镜 5–8s · 互动留白镜 4–6s
- **视频模型与打包**：MAGI-2（1080P · 16:9 · 10–30s 多镜头打包，推荐 15–25s/包，挂主角定妆图锁脸）
- **配音路线**：独立配音（Audio-First 先配音测每句精确秒数，自动回写包内时间码后再出视频）
`,
    'utf8'
  )

  writeFileSync(
    join(dir, 'fact-check.md'),
    `# 科学事实独立核查表：${title}

## 1. 核心科学问题与准确结论
- **核心问题**：${title}
- **科学准确结论（成人级基准）**：待调研填写

## 2. 逐条核查清单（全部 VERIFIED 后方可进入人工门禁 1）

| 序号 | 剧本拟讲述内容 | 科学事实核实 | 权威信源 | 状态 |
|---|---|---|---|---|
| 1 | 待填写 | 待核实 | 待补充 | PENDING |

## 3. 儿童比喻安全性审查（简化不失真）
- 待填写

## 4. 常见童书/网络误区排雷
- 待填写
`,
    'utf8'
  )

  const storyboard = {
    episodeSlug: opts.slug,
    title,
    ageGroup: '3-6',
    targetDurationSec: opts.duration,
    visualStyle: '温暖明亮的皮克斯风格 3D 绘本动画，柔和自然光，圆润可爱造型，低饱和护眼质感，严禁画面中出现任何文字、字母、数字或水印',
    characters: [
      {
        id: 'host',
        name: '小豆芽',
        libtvNodeName: '主角定妆-小豆芽',
        description: '5岁圆脸好奇小女孩，扎两个小丸子头，穿鹅黄色连帽背带裙和白色帆布鞋，眼神明亮温暖',
        imagePrompt: '',
      },
      {
        id: 'guide',
        name: '云朵博士',
        libtvNodeName: '伙伴定妆-云朵博士',
        description: '圆滚滚软乎乎的白色小云朵精灵，戴一副天蓝色圆框小眼镜，表情温柔爱笑',
        imagePrompt: '',
      },
    ],
    audio: {
      defaultVoice: 'zh-CN-XiaoyiNeural',
      voices: {
        host: { voice: 'zh-CN-XiaoyiNeural', rate: '-4%' },
        guide: { voice: 'zh-CN-XiaoxiaoNeural', rate: '-10%' },
      },
      padBeforeSec: 0.2,
      padAfterSec: 0.35,
      bgmVolume: 0.16,
    },
    packs: [
      {
        id: 'pack-01',
        title: '钩子与提问',
        acts: ['钩子', '提问'],
        useCharacters: ['host', 'guide'],
        imagePrompt: '',
        videoPrompt: '',
        clipPath: './clips/pack-01.mp4',
        packDurationSec: null,
        magiDurationSec: 10,
        timecodedBeats: [],
        shots: [
          {
            id: 'shot-01',
            act: '钩子',
            shotType: 'rhythm',
            speaker: 'host',
            narration: '哇！快看前面，好神奇呀！',
            subtitleLines: ['哇！快看前面，好神奇呀！'],
            visualBeat: '近景：小豆芽瞪大眼睛惊喜指着画面前方',
            audioPath: './vo/shot-01.mp3',
            audioDurationSec: null,
            slotDurationSec: null,
            inPackStartSec: null,
            inPackEndSec: null,
          },
          {
            id: 'shot-02',
            act: '提问',
            shotType: 'dialogue',
            speaker: 'host',
            narration: `小朋友，你知道${title}吗？`,
            subtitleLines: [`小朋友，你知道${title}吗？`],
            visualBeat: '中景：小豆芽歪头微笑发问，云朵博士飘到身旁眨眼',
            audioPath: './vo/shot-02.mp3',
            audioDurationSec: null,
            slotDurationSec: null,
            inPackStartSec: null,
            inPackEndSec: null,
          },
        ],
      },
    ],
  }

  writeFileSync(join(dir, 'storyboard.json'), JSON.stringify(storyboard, null, 2) + '\n', 'utf8')

  console.log(
    JSON.stringify(
      {
        created: dir,
        files: ['brief.md', 'fact-check.md', 'storyboard.json'],
        structure: `钩子5s -> 提问5s -> 对话科普${dialogueSec}s -> 顺口溜15s -> 互动10s`,
        wordBudget: `${wordBudgetMin}-${wordBudgetMax} chars`,
      },
      null,
      2
    )
  )
}

try {
  main()
} catch (err) {
  console.error(`ERROR: ${err.message}`)
  process.exit(1)
}
