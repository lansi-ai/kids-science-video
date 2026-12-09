#!/usr/bin/env python3
"""
Batch-inspect all shot video clips in a directory and export timestamped contact sheets
for quick character consistency, glitch, and artifact QA before final assembly.

Usage:
  python inspect-clips.py ./clips --out ./qa-sheets [--step 1.0] [--cols 5]
"""

import argparse
import json
import math
import sys
from pathlib import Path

ROOT_CANDIDATE = Path(__file__).resolve().parents[4] / "tmp" / "jade-motion-tools"
if ROOT_CANDIDATE.exists() and str(ROOT_CANDIDATE) not in sys.path:
    sys.path.insert(0, str(ROOT_CANDIDATE))

try:
    import cv2  # type: ignore
    import numpy as np  # type: ignore
except ImportError as exc:
    sys.stderr.write(
        "ERROR: OpenCV (opencv-python) and numpy are required.\n"
        "Install with: pip install opencv-python numpy\n"
        f"Detail: {exc}\n"
    )
    sys.exit(1)


def inspect_clip(clip_path: Path, out_dir: Path, step_sec: float, cols: int, tile_w: int) -> dict:
    cap = cv2.VideoCapture(str(clip_path))
    if not cap.isOpened():
        raise RuntimeError(f"Failed to open clip: {clip_path}")

    fps = cap.get(cv2.CAP_PROP_FPS) or 25.0
    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT) or 0)
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH) or 0)
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT) or 0)
    duration = total_frames / fps if fps > 0 else 0.0
    tile_h = max(1, int(round(tile_w * (height / width)))) if width > 0 else int(tile_w * 9 / 16)

    timestamps = []
    t = 0.0
    while t <= max(0.0, duration - 0.05) + 1e-6:
        timestamps.append(t)
        t += step_sec
    if not timestamps:
        timestamps = [0.0]

    tiles = []
    for ts in timestamps:
        idx = min(max(0, int(round(ts * fps))), max(0, total_frames - 1))
        cap.set(cv2.CAP_PROP_POS_FRAMES, idx)
        ok, frame = cap.read()
        tile = (
            cv2.resize(frame, (tile_w, tile_h), interpolation=cv2.INTER_AREA)
            if ok and frame is not None
            else np.zeros((tile_h, tile_w, 3), dtype=np.uint8)
        )
        label = f"{idx / fps:05.2f}s | f{idx:04d}"
        cv2.rectangle(tile, (4, 4), (168, 28), (18, 22, 26), -1)
        cv2.putText(tile, label, (10, 21), cv2.FONT_HERSHEY_SIMPLEX, 0.5, (250, 250, 252), 1, cv2.LINE_AA)
        tiles.append(tile)
    cap.release()

    rows = math.ceil(len(tiles) / cols)
    header_h = 36
    sheet = np.full((header_h + rows * tile_h, cols * tile_w, 3), 20, dtype=np.uint8)
    header = f"{clip_path.name} | {width}x{height} | {fps:.1f}fps | {duration:.2f}s"
    cv2.putText(sheet, header, (12, 24), cv2.FONT_HERSHEY_SIMPLEX, 0.56, (255, 215, 130), 1, cv2.LINE_AA)

    for i, tile in enumerate(tiles):
        r, c = divmod(i, cols)
        sheet[header_h + r * tile_h : header_h + (r + 1) * tile_h, c * tile_w : (c + 1) * tile_w] = tile

    out_dir.mkdir(parents=True, exist_ok=True)
    out_file = out_dir / f"{clip_path.stem}_qa.png"
    ok, buf = cv2.imencode(".png", sheet)
    if not ok:
        raise RuntimeError(f"Failed to encode sheet for {clip_path}")
    out_file.write_bytes(buf.tobytes())
    return {
        "clip": str(clip_path),
        "durationSec": round(duration, 2),
        "resolution": f"{width}x{height}",
        "sheet": str(out_file),
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Export QA contact sheets for all episode shot clips.")
    parser.add_argument("target", help="Directory containing shot *.mp4 clips, or a single mp4 file")
    parser.add_argument("--out", default="./qa-sheets", help="Output directory for PNG contact sheets")
    parser.add_argument("--step", type=float, default=1.0, help="Seconds between sampled frames (default: 1.0)")
    parser.add_argument("--cols", type=int, default=5, help="Columns per contact sheet (default: 5)")
    parser.add_argument("--width", type=int, default=320, help="Tile width in px (default: 320)")
    args = parser.parse_args()

    target = Path(args.target).resolve()
    clips = sorted(target.glob("*.mp4")) if target.is_dir() else [target]
    if not clips:
        sys.stderr.write(f"ERROR: No .mp4 clips found at {target}\n")
        return 1

    out_dir = Path(args.out).resolve()
    results = [inspect_clip(c, out_dir, args.step, max(1, args.cols), max(160, args.width)) for c in clips]
    print(json.dumps({"clips": results}, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
