#!/usr/bin/env node
/**
 * Audio-First Voiceover Generator & MAGI-2 Multi-Shot Pack Timecode Calibrator.
 *
 * Supports both:
 *   - Multi-shot `packs[]` -> `shots[]` (recommended for MAGI-2 10-30s multi-shot clips)
 *   - Legacy flat `shots[]`
 *
 * Automatically maps per-speaker voices (`audio.voices[shot.speaker]`), measures exact
 * audio duration via FFmpeg, computes each shot's `inPackStartSec`–`inPackEndSec`,
 * calculates each pack's exact `magiDurationSec` (4..30), and outputs `timecodedBeats`
 * ready to embed in the MAGI-2 multi-shot video prompt.
 *
 * Usage:
 *   node generate-voiceover.mjs --storyboard ./ep/storyboard.json [--provider edge-tts|sapi|custom]
 */

import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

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
  if (!m) throw new Error(`Could not probe audio duration for ${filePath}`)
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3])
}

function parseArgs(argv) {
  const opts = { storyboard: null, provider: 'edge-tts', voice: null, rate: null, help: false }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    const next = () => {
      if (i + 1 >= argv.length) throw new Error(`Missing value for ${a}`)
      return argv[++i]
    }
    if (a === '--help' || a === '-h') opts.help = true
    else if (a === '--storyboard' || a === '-s') opts.storyboard = next()
    else if (a === '--provider' || a === '-p') opts.provider = next()
    else if (a === '--voice') opts.voice = next()
    else if (a === '--rate') opts.rate = next()
    else throw new Error(`Unknown argument: ${a}`)
  }
  return opts
}

function synthEdgeTts(text, outPath, voice, rate) {
  try {
    execFileSync(
      'python',
      ['-m', 'edge_tts', `--voice=${voice}`, `--rate=${rate}`, `--text=${text}`, `--write-media=${outPath}`],
      { stdio: 'pipe' }
    )
  } catch (err) {
    const msg = err.stderr ? err.stderr.toString('utf8') : err.message
    if (msg.includes('No module named edge_tts')) {
      throw new Error('Python package "edge-tts" is not installed. Run `pip install edge-tts`, or use `--provider custom`.')
    }
    throw new Error(`edge-tts failed: ${msg.trim()}`)
  }
}

function synthWindowsSapi(text, outPath) {
  const psScript = `
Add-Type -AssemblyName System.Speech
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
$zh = $synth.GetInstalledVoices() | Where-Object { $_.VoiceInfo.Culture.Name -like 'zh*' } | Select-Object -First 1
if ($zh) { $synth.SelectVoice($zh.VoiceInfo.Name) }
$synth.Rate = -1
$synth.SetOutputToWaveFile($env:VO_OUT_PATH)
$synth.Speak($env:VO_TEXT)
$synth.Dispose()
`
  execFileSync('powershell', ['-NoProfile', '-Command', psScript], {
    env: { ...process.env, VO_OUT_PATH: outPath, VO_TEXT: text },
    stdio: 'pipe',
  })
}

function resolveSpeakerVoice(sb, shot, opts) {
  const speakerCfg = shot.speaker && sb.audio?.voices?.[shot.speaker]
  return {
    voice: opts.voice ?? speakerCfg?.voice ?? sb.audio?.defaultVoice ?? sb.audio?.voice ?? 'zh-CN-XiaoyiNeural',
    rate: opts.rate ?? speakerCfg?.rate ?? sb.audio?.rate ?? '-8%',
  }
}

function buildPackAudio(ffmpeg, shots, padBefore, outWavPath) {
  const inputs = []
  const filters = []
  const labels = []
  const delayMs = Math.round(padBefore * 1000)

  shots.forEach((shot, idx) => {
    inputs.push('-i', shot._absAudio)
    const lbl = `[a${idx}]`
    filters.push(
      `[${idx}:a]aresample=48000,aformat=channel_layouts=stereo,adelay=${delayMs}|${delayMs},apad,atrim=0:${shot.slotDurationSec.toFixed(3)},asetpts=PTS-STARTPTS${lbl}`
    )
    labels.push(lbl)
  })

  if (labels.length === 1) {
    filters.push(`${labels[0]}acopy[aout]`)
  } else {
    filters.push(`${labels.join('')}concat=n=${labels.length}:v=0:a=1[aout]`)
  }

  execFileSync(
    ffmpeg,
    ['-hide_banner', '-loglevel', 'error', '-y', ...inputs, '-filter_complex', filters.join(';'), '-map', '[aout]', '-c:a', 'pcm_s16le', outWavPath],
    { stdio: 'pipe' }
  )
}

function main() {
  const opts = parseArgs(process.argv.slice(2))
  if (opts.help || !opts.storyboard) {
    console.log(`generate-voiceover.mjs — Audio-First Voiceover & MAGI-2 Pack Timecode Calibrator

Usage:
  node generate-voiceover.mjs --storyboard <storyboard.json> [--provider edge-tts|sapi|custom] [--voice <name>] [--rate -8%]
`)
    if (!opts.help) process.exit(1)
    return
  }

  if (!['edge-tts', 'sapi', 'custom'].includes(opts.provider)) {
    throw new Error(`Unsupported provider "${opts.provider}". Use edge-tts, sapi, or custom.`)
  }

  const sbPath = resolve(opts.storyboard)
  if (!existsSync(sbPath)) throw new Error(`storyboard.json not found: ${sbPath}`)
  const baseDir = dirname(sbPath)
  const sb = JSON.parse(readFileSync(sbPath, 'utf8').replace(/^\uFEFF/, ''))

  const isPackMode = Array.isArray(sb.packs) && sb.packs.length > 0
  const packs = isPackMode
    ? sb.packs
    : (Array.isArray(sb.shots) && sb.shots.length > 0 ? sb.shots.map(s => ({ id: s.id, shots: [s] })) : null)

  if (!packs) {
    throw new Error('storyboard.json must contain a non-empty "packs" or "shots" array.')
  }

  const ffmpeg = resolveFfmpeg()
  const padBefore = Number(sb.audio?.padBeforeSec ?? 0.2)
  const padAfter = Number(sb.audio?.padAfterSec ?? 0.35)
  mkdirSync(resolve(baseDir, 'vo'), { recursive: true })

  let totalEpisodeSec = 0
  const packReports = []

  for (const pack of packs) {
    if (!Array.isArray(pack.shots) || pack.shots.length === 0) {
      throw new Error(`Pack "${pack.id}" must contain a non-empty "shots" array.`)
    }
    let packCursor = 0
    const beats = []

    for (const shot of pack.shots) {
      const ext = opts.provider === 'sapi' ? 'wav' : 'mp3'
      const relAudio = opts.provider === 'custom' ? shot.audioPath : `./vo/${shot.id}.${ext}`
      if (!relAudio) throw new Error(`Shot ${shot.id} missing audioPath for custom provider.`)
      const absAudio = resolve(baseDir, relAudio)
      mkdirSync(dirname(absAudio), { recursive: true })

      const { voice, rate } = resolveSpeakerVoice(sb, shot, opts)
      if (opts.provider === 'edge-tts') {
        synthEdgeTts(shot.narration, absAudio, voice, rate)
      } else if (opts.provider === 'sapi') {
        synthWindowsSapi(shot.narration, absAudio)
      } else if (!existsSync(absAudio)) {
        throw new Error(`Custom audio file not found for ${shot.id}: ${absAudio}`)
      }

      const audioSec = Number(probeDurationSec(ffmpeg, absAudio).toFixed(2))
      const slotSec = Number((padBefore + audioSec + padAfter).toFixed(2))
      const startInPack = Number(packCursor.toFixed(2))
      const endInPack = Number((packCursor + slotSec).toFixed(2))

      shot.audioPath = relAudio
      shot.audioDurationSec = audioSec
      shot.slotDurationSec = slotSec
      shot.inPackStartSec = startInPack
      shot.inPackEndSec = endInPack
      shot._absAudio = absAudio
      if (!isPackMode) {
        shot.targetDurationSec = Math.max(4, Math.min(30, Math.ceil(slotSec)))
      }

      const beatDesc = shot.visualBeat || shot.visualSummary || shot.narration
      beats.push(`${startInPack.toFixed(1)}-${endInPack.toFixed(1)}s（${shot.act || shot.shotType || shot.id}）：${beatDesc}`)
      packCursor = endInPack
    }

    const packDur = Number(packCursor.toFixed(2))
    const magiSec = Math.max(4, Math.min(30, Math.ceil(packDur)))
    if (packDur > 30) {
      throw new Error(`Pack "${pack.id}" total duration (${packDur}s) exceeds MAGI-2 30s limit. Split into 2 packs.`)
    }

    let packAudioRel = null
    if (isPackMode) {
      packAudioRel = `./vo/${pack.id}-vo.wav`
      const packAudioAbs = resolve(baseDir, packAudioRel)
      buildPackAudio(ffmpeg, pack.shots, padBefore, packAudioAbs)
      pack.packAudioPath = packAudioRel
      pack.packDurationSec = packDur
      pack.magiDurationSec = magiSec
      pack.timecodedBeats = beats
    }

    for (const shot of pack.shots) {
      delete shot._absAudio
    }

    totalEpisodeSec += packDur
    packReports.push({
      packId: pack.id,
      shots: pack.shots.length,
      packDurationSec: packDur,
      magiDurationSec: magiSec,
      packAudioPath: packAudioRel,
      timecodedBeats: beats,
    })
  }

  writeFileSync(sbPath, JSON.stringify(sb, null, 2) + '\n', 'utf8')

  console.log(
    JSON.stringify(
      {
        mode: isPackMode ? 'multi-shot-packs' : 'flat-shots',
        provider: opts.provider,
        storyboard: sbPath,
        totalDurationSec: Number(totalEpisodeSec.toFixed(2)),
        targetDurationSec: sb.targetDurationSec ?? null,
        packs: packReports,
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
