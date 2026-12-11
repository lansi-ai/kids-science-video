#!/usr/bin/env node
/**
 * Formatted Script Review Exporter for Human Gate 1.
 *
 * Reads `storyboard.json` and generates a clean, scannable `script-review.md`
 * grouped by MAGI-2 Pack with speaker icons, line numbers, char counts,
 * emotion/SFX cues, and visual beats so creators can review & tweak lines easily.
 *
 * Usage:
 *   node export-script-review.mjs --storyboard <dir>/storyboard.json [--out <dir>/script-review.md]
 */

import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

const SPEAKER_BADGE = {
  host: '🌱 小豆芽',
  guide: '☁️ 云朵博士',
}

function parseArgs(argv) {
  const opts = { storyboard: null, out: null, help: false }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    const next = () => {
      if (i + 1 >= argv.length) throw new Error(`Missing value for ${a}`)
      return argv[++i]
    }
    if (a === '--help' || a === '-h') opts.help = true
    else if (a === '--storyboard' || a === '-s') opts.storyboard = next()
    else if (a === '--out' || a === '-o') opts.out = next()
    else throw new Error(`Unknown argument: ${a}`)
  }
  return opts
}

function countCnChars(text) {
  return (text || '').replace(/[\s，。！？、：；“”‘’（）()!?.,—…~]/g, '').length
}

function main() {
  const opts = parseArgs(process.argv.slice(2))
  if (opts.help || !opts.storyboard) {
    console.log(`export-script-review.mjs — Export clean Markdown script review sheet for Human Gate 1

Usage:
  node export-script-review.mjs --storyboard <storyboard.json> [--out <script-review.md>]
`)
    if (!opts.help) process.exit(1)
    return
  }

  const sbPath = resolve(opts.storyboard)
  if (!existsSync(sbPath)) throw new Error(`storyboard.json not found: ${sbPath}`)
  const sb = JSON.parse(readFileSync(sbPath, 'utf8').replace(/^\uFEFF/, ''))
  const outPath = opts.out ? resolve(opts.out) : resolve(dirname(sbPath), 'script-review.md')

  const packs = Array.isArray(sb.packs) && sb.packs.length > 0
    ? sb.packs
    : [{ id: 'pack-01', title: '全片分镜', shots: sb.shots || [] }]

  const allShots = packs.flatMap(p => p.shots || [])
  const totalChars = allShots.reduce((acc, s) => acc + countCnChars(s.narration), 0)
  const estSec = Math.round(totalChars / 3.0)

  const lines = []
  lines.push(`# 🎬 台词人工审核表：${sb.title || sb.episodeSlug || '未命名剧集'}`)
  lines.push('')
  lines.push(`- **目标受众**：${sb.ageGroup || '3-6'} 岁启蒙 · **目标时长**：约 ${sb.targetDurationSec || estSec} 秒（当前 ${totalChars} 字，预估配音 ~${estSec} 秒）`)
  lines.push(`- **分镜包数量**：${packs.length} 个 \`MAGI-2\` 多镜头包 · **总镜头数**：${allShots.length} 镜`)
  lines.push(`- **修改方式**：直接回复 **「#03 改成：……」「#07 删掉」** 或直接编辑本文件，确认后再启动配音与视频生成（0 积分损耗）。`)
  lines.push('')

  let shotNum = 1
  for (const pack of packs) {
    const pShots = pack.shots || []
    const pChars = pShots.reduce((acc, s) => acc + countCnChars(s.narration), 0)
    const pDurLabel = pack.packDurationSec ? `实测 ${pack.packDurationSec}s` : `预估 ~${Math.round(pChars / 3.0)}s`
    lines.push(`## 📦 ${pack.id} · ${pack.title || ''}（${pShots.length} 镜 · ${pChars} 字 · ${pDurLabel}）`)
    lines.push('')
    lines.push('| 镜号 | 幕次 | 角色 | 台词（审核/修改区） | 字数 | 语气/音效 | 画面简述 |')
    lines.push('|---:|---|---|---|---:|---|---|')

    for (const s of pShots) {
      const num = `#${String(shotNum++).padStart(2, '0')}`
      const act = s.act || s.shotType || '-'
      const role = SPEAKER_BADGE[s.speaker] || s.speaker || '角色'
      const text = (s.narration || '').replace(/\|/g, '｜').replace(/\r?\n/g, ' ')
      const chars = countCnChars(s.narration)
      const cue = (s.emotionCue || s.sfxCue || (s.shotType === 'interactive' ? '互动停顿' : s.shotType === 'rhythm' ? '轻快活泼' : '自然生动')).replace(/\|/g, '｜')
      const visual = (s.visualBeat || s.visualSummary || '-').replace(/\|/g, '｜').replace(/\r?\n/g, ' ')
      lines.push(`| ${num} | ${act} | ${role} | ${text} | ${chars} | ${cue} | ${visual} |`)
    }
    lines.push('')
  }

  lines.push('---')
  lines.push('### ✅ 人工审核自检（30 秒速查）')
  lines.push('1. **孩子会笑吗？** 开头 8 秒有没有搞笑小事故/翻车画面，而不是一上来就讲课？')
  lines.push('2. **像故事不像课堂？** 云朵博士有没有连续说教超过 2 句？科学概念有没有变成可爱拟人小精灵？')
  lines.push('3. **有参与感与记忆点？** 中段有没有 1 次屏幕互动（数 3-2-1 / 吹口气），结尾有没有「固定 IP 口号 + 圆孔黑屏眨眼叮~」？')
  lines.push('')

  const md = lines.join('\n')
  writeFileSync(outPath, md, 'utf8')

  // Also write a consolidated self-contained `plan.md` next to storyboard.json
  const epDir = dirname(sbPath)
  const planPath = resolve(epDir, 'plan.md')
  const briefPath = resolve(epDir, 'brief.md')
  const factPath = resolve(epDir, 'fact-check.md')
  const briefText = existsSync(briefPath) ? readFileSync(briefPath, 'utf8').trim() : ''
  const factText = existsSync(factPath) ? readFileSync(factPath, 'utf8').trim() : ''

  const planLines = [
    `# 完整制作方案：${sb.title || sb.episodeSlug || '未命名剧集'}`,
    '',
    `- **剧集标识**：\`${sb.episodeSlug || 'episode'}\``,
    `- **目标受众**：${sb.ageGroup || '3-6'} 岁启蒙 · **目标时长**：约 ${sb.targetDurationSec || estSec} 秒（${packs.length} 个 \`MAGI-2\` 多镜头包 · ${allShots.length} 镜 · ${totalChars} 字）`,
    '- **系列常驻母带**：直接复用 `series/host-xiaodouya.png`、`series/guide-yunduo.png`、`series/voice-xiaodouya.wav`、`series/voice-yunduo.wav`、`series/sfx-ding.wav`',
    '',
  ]
  if (briefText) {
    planLines.push('---', '', briefText, '')
  }
  if (factText) {
    planLines.push('---', '', factText, '')
  }
  planLines.push(
    '---',
    '',
    md,
    '---',
    '',
    '## 技术制作管线（闸门 1 确认后执行）',
    '',
    '1. **LibTV 原生配音 & BGM**：上传双主角母带 → `Seed Audio 1.5` (`audio2audio`) 克隆全部台词并抽听 → `Mureka V8` 纯乐器 BGM → `generate-voiceover.mjs --provider custom` 校准时长并自动生成 `vo/pack-XX-vo.wav`。',
    '2. **首帧 & 音频驱动对口型视频**：`Lib Image 2.6 Pro` (`image2image`, 2K) 生成各包首帧并抽检 → 上传 `vo/pack-XX-vo.wav` 连入 `MAGI-2` (`mixed2video`, 1080P) 驱动对口型生成多镜头包 → `inspect-clips.py` 网格质检。',
    '3. **成片合成 & 招牌收尾**：`assemble-video.mjs` 自动输出 1080P `final.mp4` + `final.srt`（幼圆硬字幕 + BGM 自动闪避 + 最后 2.4 秒圆孔黑屏收缩至头像大小 + 调皮眨眼 + `sfx-ding.wav`「叮~」铃音），抽听抽帧验收后交付。',
    ''
  )
  writeFileSync(planPath, planLines.join('\n'), 'utf8')
  console.log(md)
}

try {
  main()
} catch (err) {
  console.error(`ERROR: ${err.message}`)
  process.exit(1)
}
