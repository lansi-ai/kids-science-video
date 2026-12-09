#!/usr/bin/env node
/**
 * Final 1080P MP4 Assembler for Ages 3-6 Kids Science Videos.
 *
 * Supports BOTH:
 *   - MAGI-2 Multi-Shot `packs[]` -> `shots[]` (4-6 long video packs + per-shot independent VO & subtitles)
 *   - Legacy flat `shots[]`
 *
 * Features:
 *   - Exact video-to-voiceover slot alignment (clones final frame seamlessly if a clip is slightly shorter)
 *   - Auto-generates `final.srt` + large rounded Chinese ASS subtitles (`YouYuan`, bottom safe zone)
 *   - Optional looping `--bgm` with automatic vocal ducking (`sidechaincompress`)
 *
 * Usage:
 *   node assemble-video.mjs --storyboard ./ep/storyboard.json --out ./ep/final.mp4 [--bgm ./bgm.mp3] [--no-subtitles]
 */

import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, extname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url))
const DEFAULT_DING_SFX = resolve(SCRIPT_DIR, '../series/sfx-ding.wav')

const KNOWN_FFMPEG_PATHS = [
  process.env.FFMPEG_PATH,
  'ffmpeg',
  'C:\\Program Files\\ShadowBot\\shadowbot-6.2.23\\ffmpeg.exe',
].filter(Boolean)

function resolveFfmpeg() {
  for (const candidate of KNOWN_FFMPEG_PATHS) {
    if (candidate !== 'ffmpeg' && !existsSync(candidate)) continue
    try {
      execFileSync(candidate, ['-version'], { stdio: 'ignore' })
      return candidate
    } catch {
      // try next
    }
  }
  throw new Error('FFmpeg not found. Install ffmpeg on PATH or set FFMPEG_PATH.')
}

function probeDurationSec(ffmpeg, filePath) {
  let stderr = ''
  try {
    execFileSync(ffmpeg, ['-i', filePath], { stdio: ['ignore', 'ignore', 'pipe'] })
  } catch (err) {
    stderr = err.stderr ? err.stderr.toString('utf8') : ''
  }
  const m = stderr.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/)
  return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : 0
}

function formatSrtTime(sec) {
  const ms = Math.max(0, Math.round(sec * 1000))
  const h = Math.floor(ms / 3600000)
  const m = Math.floor((ms % 3600000) / 60000)
  const s = Math.floor((ms % 60000) / 1000)
  const rem = ms % 1000
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(rem).padStart(3, '0')}`
}

function formatAssTime(sec) {
  const cs = Math.max(0, Math.round(sec * 100))
  const h = Math.floor(cs / 360000)
  const m = Math.floor((cs % 360000) / 6000)
  const s = Math.floor((cs % 6000) / 100)
  const rem = cs % 100
  return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(rem).padStart(2, '0')}`
}

function escapeAssFilterPath(filePath) {
  return filePath
    .replace(/\\/g, '/')
    .replace(/:/g, '\\:')
    .replace(/'/g, "\\'")
}

function splitSubtitleChunks(shot) {
  if (Array.isArray(shot.subtitleLines) && shot.subtitleLines.length > 0) {
    return shot.subtitleLines.filter(Boolean)
  }
  const raw = (shot.narration || '').trim()
  if (!raw) return []
  const parts = raw.split(/(?<=[。！？!?，,])/).map(s => s.trim()).filter(Boolean)
  const merged = []
  for (const p of parts) {
    if (merged.length > 0 && merged[merged.length - 1].length + p.length <= 14) {
      merged[merged.length - 1] += p
    } else {
      merged.push(p)
    }
  }
  return merged
}

function parseArgs(argv) {
  const opts = {
    storyboard: null,
    out: null,
    bgm: null,
    fps: 25,
    crf: 19,
    noSubtitles: false,
    noIrisOut: false,
    irisCx: 0.5,
    irisCy: 0.45,
    dingSfx: null,
    help: false,
  }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    const next = () => {
      if (i + 1 >= argv.length) throw new Error(`Missing value for ${a}`)
      return argv[++i]
    }
    if (a === '--help' || a === '-h') opts.help = true
    else if (a === '--storyboard' || a === '-s') opts.storyboard = next()
    else if (a === '--out' || a === '-o') opts.out = next()
    else if (a === '--bgm') opts.bgm = next()
    else if (a === '--fps') opts.fps = Number(next())
    else if (a === '--crf') opts.crf = Number(next())
    else if (a === '--no-subtitles') opts.noSubtitles = true
    else if (a === '--no-iris-out') opts.noIrisOut = true
    else if (a === '--iris-cx') opts.irisCx = Number(next())
    else if (a === '--iris-cy') opts.irisCy = Number(next())
    else if (a === '--ding-sfx') opts.dingSfx = next()
    else throw new Error(`Unknown argument: ${a}`)
  }
  return opts
}

function main() {
  const opts = parseArgs(process.argv.slice(2))
  if (opts.help || !opts.storyboard || !opts.out) {
    console.log(`assemble-video.mjs — Final 1080P Kids Science MP4 Assembler (Multi-Shot Pack Aware)

Usage:
  node assemble-video.mjs --storyboard <storyboard.json> --out <final.mp4> [--bgm <bgm.mp3>] [--no-subtitles]
`)
    if (!opts.help) process.exit(1)
    return
  }

  const sbPath = resolve(opts.storyboard)
  if (!existsSync(sbPath)) throw new Error(`storyboard.json not found: ${sbPath}`)
  const baseDir = dirname(sbPath)
  const sb = JSON.parse(readFileSync(sbPath, 'utf8').replace(/^\uFEFF/, ''))

  const isPackMode = Array.isArray(sb.packs) && sb.packs.length > 0
  const rawPacks = isPackMode
    ? sb.packs
    : (Array.isArray(sb.shots) && sb.shots.length > 0
        ? sb.shots.map(s => ({ id: s.id, clipPath: s.clipPath, shots: [s] }))
        : null)

  if (!rawPacks) throw new Error('storyboard.json must contain a non-empty "packs" or "shots" array.')

  const ffmpeg = resolveFfmpeg()
  const outPath = resolve(opts.out)
  mkdirSync(dirname(outPath), { recursive: true })

  const padBefore = Number(sb.audio?.padBeforeSec ?? 0.2)
  const padAfter = Number(sb.audio?.padAfterSec ?? 0.35)
  const bgmVol = Number(sb.audio?.bgmVolume ?? 0.16)
  const bgmPath = opts.bgm ? resolve(opts.bgm) : null
  if (bgmPath && !existsSync(bgmPath)) throw new Error(`BGM file not found: ${bgmPath}`)

  const resolvedPacks = rawPacks.map((pack, pIdx) => {
    const clip = resolve(baseDir, pack.clipPath || `./clips/${pack.id}.mp4`)
    if (!existsSync(clip)) throw new Error(`Missing video clip for ${pack.id}: ${clip}`)
    const clipDur = probeDurationSec(ffmpeg, clip)

    let packSlotSum = 0
    const shots = pack.shots.map(shot => {
      const vo = resolve(baseDir, shot.audioPath || `./vo/${shot.id}.mp3`)
      if (!existsSync(vo)) throw new Error(`Missing voiceover audio for ${shot.id}: ${vo}`)
      const voDur = probeDurationSec(ffmpeg, vo)
      const slotDur = Number((shot.slotDurationSec ?? (padBefore + voDur + padAfter)).toFixed(3))
      packSlotSum += slotDur
      return { shot, vo, voDur, slotDur }
    })

    return {
      id: pack.id,
      idx: pIdx,
      clip,
      clipDur,
      packDur: Number(packSlotSum.toFixed(3)),
      shots,
    }
  })

  // Build SRT + ASS subtitles across all packs and inner shots
  const srtLines = []
  const assEvents = []
  let cursor = 0
  let srtIdx = 1

  for (const pack of resolvedPacks) {
    for (const item of pack.shots) {
      const chunks = splitSubtitleChunks(item.shot)
      const totalChars = chunks.reduce((acc, c) => acc + c.length, 0) || 1
      let subCursor = cursor + padBefore
      for (const chunk of chunks) {
        const segDur = (chunk.length / totalChars) * item.voDur
        const t0 = subCursor
        const t1 = Math.min(cursor + item.slotDur - 0.04, subCursor + segDur)
        srtLines.push(`${srtIdx}\n${formatSrtTime(t0)} --> ${formatSrtTime(t1)}\n${chunk}\n`)
        assEvents.push(`Dialogue: 0,${formatAssTime(t0)},${formatAssTime(t1)},KidsSub,,0,0,0,,${chunk}`)
        srtIdx++
        subCursor = t1
      }
      cursor += item.slotDur
    }
  }

  const totalDur = cursor
  const stem = outPath.slice(0, outPath.length - extname(outPath).length)
  const srtPath = `${stem}.srt`
  const assPath = `${stem}.ass`
  writeFileSync(srtPath, srtLines.join('\n'), 'utf8')

  const assContent = `[Script Info]
ScriptType: v4.00+
PlayResX: 1920
PlayResY: 1080
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: KidsSub,YouYuan,62,&H00FFFFFF,&H0000FFFF,&H00262018,&H64000000,-1,0,0,0,100,100,2,0,1,4,2,2,80,80,58,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
${assEvents.join('\n')}
`
  writeFileSync(assPath, assContent, 'utf8')

  // Build FFmpeg complex filtergraph: pack videos + all inner shot voiceovers + optional BGM ducking + ASS burn-in
  const inputs = []
  const filters = []
  const vLabels = []
  const aLabels = []
  let inputCounter = 0
  let audioCounter = 0

  for (const pack of resolvedPacks) {
    const hasExactShotBounds = pack.shots.every(
      item => Number.isFinite(item.shot.vStartSec) && Number.isFinite(item.shot.vEndSec) && item.shot.vEndSec > item.shot.vStartSec
    )

    if (hasExactShotBounds && pack.shots.length > 0) {
      pack.shots.forEach((item, sIdx) => {
        const vStart = Number(item.shot.vStartSec)
        const vEnd = Number(item.shot.vEndSec)
        const vDur = Math.max(0.2, vEnd - vStart)
        const targetDur = item.slotDur
        const ptsScale = Math.min(1.55, Math.max(0.68, (targetDur * 1.01) / vDur))
        const vIn = inputCounter++
        inputs.push('-ss', vStart.toFixed(3), '-t', vDur.toFixed(3), '-i', pack.clip)
        const vLbl = `[vs_${pack.idx}_${sIdx}]`
        filters.push(
          `[${vIn}:v]setpts=(PTS-STARTPTS)*${ptsScale.toFixed(4)},fps=${opts.fps},scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,setsar=1,trim=0:${targetDur.toFixed(3)},setpts=PTS-STARTPTS${vLbl}`
        )
        vLabels.push(vLbl)
      })
    } else {
      const vIn = inputCounter++
      inputs.push('-i', pack.clip)
      const vLbl = `[vp${pack.idx}]`
      filters.push(
        `[${vIn}:v]fps=${opts.fps},scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,setsar=1,trim=0:${pack.packDur.toFixed(3)},setpts=PTS-STARTPTS${vLbl}`
      )
      vLabels.push(vLbl)
    }

    for (const item of pack.shots) {
      const aIn = inputCounter++
      inputs.push('-i', item.vo)
      const aLbl = `[as${audioCounter++}]`
      const delayMs = Math.round(padBefore * 1000)
      filters.push(
        `[${aIn}:a]aresample=48000,aformat=channel_layouts=stereo,adelay=${delayMs}|${delayMs},apad,atrim=0:${item.slotDur.toFixed(3)},asetpts=PTS-STARTPTS${aLbl}`
      )
      aLabels.push(aLbl)
    }
  }

  let bgmIndex = -1
  if (bgmPath) {
    bgmIndex = inputCounter++
    inputs.push('-stream_loop', '-1', '-i', bgmPath)
  }

  const useIrisOut = !opts.noIrisOut && totalDur >= 3.5
  const irisDur = 2.4
  const irisStart = Math.max(0, totalDur - irisDur)
  const dingPath = opts.dingSfx ? resolve(opts.dingSfx) : (existsSync(DEFAULT_DING_SFX) ? DEFAULT_DING_SFX : null)
  let dingIndex = -1
  if (useIrisOut && dingPath && existsSync(dingPath)) {
    dingIndex = inputCounter++
    inputs.push('-i', dingPath)
  }

  const vPreIrisLbl = useIrisOut ? '[vpreiris]' : '[vout]'
  const vConcatLbl = opts.noSubtitles ? vPreIrisLbl : '[vcat]'
  if (vLabels.length === 1) {
    filters.push(`${vLabels[0]}setpts=PTS-STARTPTS${vConcatLbl}`)
  } else {
    filters.push(`${vLabels.join('')}concat=n=${vLabels.length}:v=1:a=0${vConcatLbl}`)
  }

  if (!opts.noSubtitles) {
    const escapedAss = escapeAssFilterPath(assPath)
    filters.push(`${vConcatLbl}ass='${escapedAss}'${vPreIrisLbl}`)
  }

  if (useIrisOut) {
    const cx = Math.round(480 * opts.irisCx)
    const cy = Math.round(270 * opts.irisCy)
    // Shrinks full-screen -> avatar circle (0..0.85s), holds on cheeky wink (0.85..1.95s), snaps to black (1.95..2.40s)
    const alphaExpr = `clip((hypot(X-${cx}\\,Y-${cy})-if(lt(T\\,0.85)\\,300-272.94*T\\,if(lt(T\\,1.95)\\,68\\,max(0\\,68*(2.4-T)/0.45))))*64\\,0\\,255)`
    filters.push(
      `color=c=black:s=480x270:d=${irisDur.toFixed(3)}:r=${opts.fps},format=rgba,` +
      `geq=r=0:g=0:b=0:a='${alphaExpr}',scale=1920:1080:flags=bilinear,` +
      `setpts=PTS+${irisStart.toFixed(3)}/TB[iris_mask];` +
      `${vPreIrisLbl}[iris_mask]overlay=0:0:enable='gte(t,${irisStart.toFixed(3)})':eof_action=pass[vout]`
    )
  }

  if (aLabels.length === 1) {
    filters.push(`${aLabels[0]}volume=1.0[vo_all]`)
  } else {
    filters.push(`${aLabels.join('')}concat=n=${aLabels.length}:v=0:a=1,volume=1.0[vo_all]`)
  }

  let baseAudioLabel = '[vo_all]'
  if (bgmIndex >= 0) {
    filters.push(
      `[vo_all]asplit=2[vo_main][vo_sc];` +
      `[${bgmIndex}:a]aresample=48000,aformat=channel_layouts=stereo,atrim=0:${totalDur.toFixed(3)},volume=${bgmVol.toFixed(2)},afade=t=in:st=0:d=1.2,afade=t=out:st=${Math.max(0, totalDur - 1.8).toFixed(2)}:d=1.8[bgm_raw];` +
      `[bgm_raw][vo_sc]sidechaincompress=threshold=0.03:ratio=6:attack=25:release=350[bgm_ducked];` +
      `[vo_main][bgm_ducked]amix=inputs=2:duration=first:dropout_transition=2[a_with_bgm]`
    )
    baseAudioLabel = '[a_with_bgm]'
  }

  let finalAudioLabel = baseAudioLabel
  if (dingIndex >= 0) {
    const dingDelayMs = Math.round((irisStart + 1.05) * 1000)
    filters.push(
      `[${dingIndex}:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.85,adelay=${dingDelayMs}|${dingDelayMs}[ding_sfx];` +
      `${baseAudioLabel}[ding_sfx]amix=inputs=2:duration=first:dropout_transition=2,volume=1.35[aout]`
    )
    finalAudioLabel = '[aout]'
  }

  const ffArgs = [
    '-hide_banner', '-loglevel', 'error', '-y',
    ...inputs,
    '-filter_complex', filters.join(';'),
    '-map', '[vout]',
    '-map', finalAudioLabel,
    '-c:v', 'libx264',
    '-profile:v', 'high',
    '-pix_fmt', 'yuv420p',
    '-crf', String(opts.crf),
    '-preset', 'medium',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-movflags', '+faststart',
    outPath,
  ]

  execFileSync(ffmpeg, ffArgs, { stdio: 'inherit' })

  const outBytes = statSync(outPath).size
  console.log(
    JSON.stringify(
      {
        mode: isPackMode ? 'multi-shot-packs' : 'flat-shots',
        output: outPath,
        subtitlesSrt: srtPath,
        subtitlesBurned: !opts.noSubtitles,
        sizeMB: Number((outBytes / (1024 * 1024)).toFixed(2)),
        durationSec: Number(totalDur.toFixed(2)),
        packs: resolvedPacks.length,
        totalShots: resolvedPacks.reduce((acc, p) => acc + p.shots.length, 0),
        hasBgm: Boolean(bgmPath),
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
