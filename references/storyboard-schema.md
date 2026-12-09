# `storyboard.json` Schema (MAGI-2 Multi-Shot Packs)

`storyboard.json` organizes shots into **`packs[]`** (`10–30s` `MAGI-2` multi-shot generation units, recommended `15–25s`), where each pack contains multiple inner `shots[]` (`2–8s` tiered beats) with independent per-shot voiceover.

## 1. JSON Structure

```json
{
  "episodeSlug": "why-sky-is-blue",
  "title": "为什么天空是蓝色的？",
  "ageGroup": "3-6",
  "targetDurationSec": 90,
  "visualStyle": "温暖明亮的皮克斯风格 3D 绘本动画，柔和自然光，圆润可爱造型，低饱和护眼质感",
  "characters": [
    {
      "id": "host",
      "name": "小豆芽",
      "libtvNodeName": "主角定妆-小豆芽",
      "description": "5岁圆脸好奇小女孩，扎两个小丸子头，穿鹅黄色背带裙，大眼睛充满好奇"
    },
    {
      "id": "guide",
      "name": "云朵博士",
      "libtvNodeName": "伙伴定妆-云朵博士",
      "description": "圆滚滚软乎乎的白色小云朵精灵，戴一副天蓝色圆框小眼镜，表情温柔爱笑"
    }
  ],
  "audio": {
    "defaultVoice": "zh-CN-XiaoyiNeural",
    "voices": {
      "host": { "voice": "zh-CN-XiaoyiNeural", "rate": "-4%" },
      "guide": { "voice": "zh-CN-XiaoxiaoNeural", "rate": "-10%" }
    },
    "padBeforeSec": 0.2,
    "padAfterSec": 0.35,
    "bgmVolume": 0.16
  },
  "packs": [
    {
      "id": "pack-01",
      "title": "钩子与提问",
      "acts": ["钩子", "提问"],
      "useCharacters": ["host", "guide"],
      "imagePrompt": "...",
      "videoPrompt": "...",
      "clipPath": "./clips/pack-01.mp4",
      "packDurationSec": null,
      "magiDurationSec": 10,
      "timecodedBeats": [],
      "shots": [
        {
          "id": "shot-01",
          "act": "钩子",
          "shotType": "rhythm",
          "speaker": "host",
          "narration": "哇！快看天空，怎么变成蓝宝石啦！",
          "subtitleLines": ["哇！快看天空，", "怎么变成蓝宝石啦！"],
          "visualBeat": "特写：小豆芽惊喜抬头指着蔚蓝晴空，阳光洒在脸上",
          "audioPath": "./vo/shot-01.mp3",
          "audioDurationSec": null,
          "slotDurationSec": null,
          "inPackStartSec": null,
          "inPackEndSec": null
        }
      ]
    }
  ]
}
```

## 2. Audio-First -> `MAGI-2` Multi-Shot Prompting

1. Run `generate-voiceover.mjs` **before** generating any video:
   - Each shot gets its exact `audioDurationSec`, `slotDurationSec`, and `inPackStartSec`–`inPackEndSec`.
   - Each pack gets its exact `magiDurationSec` (`4..30`) and `timecodedBeats` array (e.g. `0.0-3.1s：[特写] 小豆芽惊喜抬头...`).
2. Generate the pack's opening keyframe with `Lib Image 2.6 Pro` (`--left 主角定妆-小豆芽 --left 伙伴定妆-云朵博士`).
3. Assemble the pack's `videoPrompt` directly from `timecodedBeats` and invoke `MAGI-2`:
   ```sh
   libtv node create "视频-pack-01" -t video --prompt "<videoPrompt>" \
     --set "model=MAGI-2" --set "modeType=mixed2video" --set "ratio=16:9" --set "resolution=1080p" \
     --set "duration=<magiDurationSec>" --set "count=1" \
     --left "首帧-pack-01" --left "主角定妆-小豆芽" --left "伙伴定妆-云朵博士" --run
   ```
4. Always start every `videoPrompt` with:
   `以第一张参考图为严格起点，全程保持角色外貌与服装与参考图一致，按以下精确时间轴自然切换分镜，画面柔和明亮无闪烁，严禁出现任何文字、字母、数字或水印。`
