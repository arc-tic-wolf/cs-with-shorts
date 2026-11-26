#!/usr/bin/env python3
"""
Generate per-scene neural voiceover audio and exact word-level timestamps
using Microsoft Edge Neural TTS (edge-tts), then stitch into narration.wav
and emit timeline.json for deterministic video frame synchronization.
"""

import argparse
import asyncio
import json
import os
import re
import subprocess
import sys
from pathlib import Path


def probe_duration(media_path: Path) -> float:
    """Return exact duration in seconds using ffprobe."""
    cmd = [
        "ffprobe",
        "-v",
        "error",
        "-show_entries",
        "format=duration",
        "-of",
        "default=noprint_wrappers=1:nokey=1",
        str(media_path),
    ]
    result = subprocess.run(cmd, capture_output=True, text=True, check=True)
    return float(result.stdout.strip())


async def synthesize_scene_edge(
    text: str,
    out_mp3: Path,
    voice: str,
    rate: str,
    pitch: str,
) -> list[dict]:
    """Synthesize a single scene via edge-tts and collect WordBoundary timestamps."""
    import edge_tts

    communicate = edge_tts.Communicate(
        text=text,
        voice=voice,
        rate=rate,
        pitch=pitch,
        boundary="WordBoundary",
    )

    words: list[dict] = []
    with open(out_mp3, "wb") as audio_file:
        async for chunk in communicate.stream():
            if chunk["type"] == "audio":
                audio_file.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                start_sec = chunk["offset"] / 10_000_000.0
                dur_sec = chunk["duration"] / 10_000_000.0
                words.append(
                    {
                        "word": chunk["text"],
                        "start": round(start_sec, 4),
                        "end": round(start_sec + dur_sec, 4),
                    }
                )
    return words


def synthesize_scene_windows_fallback(text: str, out_wav: Path) -> list[dict]:
    """Offline fallback using Windows System.Speech if edge-tts is unavailable."""
    safe_text = text.replace("'", "''")
    ps_script = (
        "Add-Type -AssemblyName System.Speech; "
        "$s = New-Object System.Speech.Synthesis.SpeechSynthesizer; "
        "$s.Rate = 1; "
        f"$s.SetOutputToWaveFile('{str(out_wav)}'); "
        f"$s.Speak('{safe_text}'); "
        "$s.Dispose();"
    )
    subprocess.run(
        ["powershell", "-NoProfile", "-Command", ps_script],
        check=True,
        capture_output=True,
    )
    duration = probe_duration(out_wav)
    tokens = re.findall(r"\S+", text)
    if not tokens:
        return []
    step = duration / len(tokens)
    return [
        {
            "word": tok,
            "start": round(i * step, 4),
            "end": round((i + 1) * step, 4),
        }
        for i, tok in enumerate(tokens)
    ]


def normalize_to_wav(src: Path, dst: Path, pad_after: float) -> float:
    """Convert scene audio to 44.1kHz stereo WAV with optional trailing silence."""
    af_filters = ["aresample=44100"]
    if pad_after > 0:
        af_filters.append(f"apad=pad_dur={pad_after:.3f}")
    cmd = [
        "ffmpeg",
        "-y",
        "-i",
        str(src),
        "-af",
        ",".join(af_filters),
        "-ac",
        "2",
        "-ar",
        "44100",
        "-c:a",
        "pcm_s16le",
        str(dst),
    ]
    subprocess.run(cmd, check=True, capture_output=True)
    return probe_duration(dst)


def concat_wavs(wav_files: list[Path], out_wav: Path) -> None:
    """Concatenate normalized WAV files cleanly via ffmpeg concat demuxer."""
    list_file = out_wav.parent / "concat_list.txt"
    lines = [f"file '{p.resolve().as_posix()}'" for p in wav_files]
    list_file.write_text("\n".join(lines), encoding="utf-8")
    cmd = [
        "ffmpeg",
        "-y",
        "-f",
        "concat",
        "-safe",
        "0",
        "-i",
        str(list_file),
        "-c:a",
        "pcm_s16le",
        str(out_wav),
    ]
    subprocess.run(cmd, check=True, capture_output=True)


async def build_narration(script_path: Path, out_dir: Path, config: dict) -> None:
    script = json.loads(script_path.read_text(encoding="utf-8"))
    scenes = script.get("scenes", [])
    if not scenes:
        raise ValueError("script.json must contain a non-empty 'scenes' array.")

    out_dir.mkdir(parents=True, exist_ok=True)
    voice_cfg = config.get("voice", {})
    voice = script.get("voice", voice_cfg.get("name", "en-US-AndrewMultilingualNeural"))
    fallback_voice = voice_cfg.get("fallbackVoice", "en-US-BrianNeural")
    rate = voice_cfg.get("rate", "+6%")
    pitch = voice_cfg.get("pitch", "+0Hz")

    timeline_scenes = []
    all_words = []
    scene_wavs: list[Path] = []
    cursor = 0.0

    for idx, scene in enumerate(scenes):
        scene_id = scene.get("id", f"scene_{idx:02d}")
        narration = scene.get("narration", "").strip()
        pause_after = float(scene.get("pauseAfter", 0.35))
        raw_mp3 = out_dir / f"{idx:02d}_{scene_id}.mp3"
        norm_wav = out_dir / f"{idx:02d}_{scene_id}.wav"

        if not narration:
            # Generate pure silence for non-narrated scenes
            silent_dur = max(float(scene.get("duration", 1.5)), 0.5)
            subprocess.run(
                [
                    "ffmpeg",
                    "-y",
                    "-f",
                    "lavfi",
                    "-i",
                    "anullsrc=r=44100:cl=stereo",
                    "-t",
                    f"{silent_dur:.3f}",
                    "-c:a",
                    "pcm_s16le",
                    str(norm_wav),
                ],
                check=True,
                capture_output=True,
            )
            scene_words = []
            speech_dur = silent_dur
            total_scene_dur = silent_dur
        else:
            scene_words = []
            try:
                scene_words = await synthesize_scene_edge(
                    narration, raw_mp3, voice, rate, pitch
                )
                speech_dur = probe_duration(raw_mp3)
                total_scene_dur = normalize_to_wav(raw_mp3, norm_wav, pause_after)
            except Exception as primary_err:
                print(
                    f"[tts] Primary voice '{voice}' failed ({primary_err}); trying fallback...",
                    file=sys.stderr,
                )
                try:
                    scene_words = await synthesize_scene_edge(
                        narration, raw_mp3, fallback_voice, rate, pitch
                    )
                    speech_dur = probe_duration(raw_mp3)
                    total_scene_dur = normalize_to_wav(raw_mp3, norm_wav, pause_after)
                except Exception as fallback_err:
                    print(
                        f"[tts] Fallback edge-tts failed ({fallback_err}); using Windows SAPI.",
                        file=sys.stderr,
                    )
                    raw_wav = out_dir / f"{idx:02d}_{scene_id}_sapi.wav"
                    scene_words = synthesize_scene_windows_fallback(narration, raw_wav)
                    speech_dur = probe_duration(raw_wav)
                    total_scene_dur = normalize_to_wav(raw_wav, norm_wav, pause_after)

        # Fallback word timing if edge-tts did not return word boundaries
        if narration and not scene_words:
            tokens = re.findall(r"\S+", narration)
            step = speech_dur / max(len(tokens), 1)
            scene_words = [
                {
                    "word": tok,
                    "start": round(i * step, 4),
                    "end": round((i + 1) * step, 4),
                }
                for i, tok in enumerate(tokens)
            ]

        shifted_words = []
        for w in scene_words:
            shifted = {
                "word": w["word"],
                "start": round(cursor + w["start"], 4),
                "end": round(cursor + w["end"], 4),
                "sceneId": scene_id,
            }
            shifted_words.append(shifted)
            all_words.append(shifted)

        timeline_scenes.append(
            {
                "id": scene_id,
                "index": idx,
                "start": round(cursor, 4),
                "speechEnd": round(cursor + speech_dur, 4),
                "end": round(cursor + total_scene_dur, 4),
                "duration": round(total_scene_dur, 4),
                "sfx": scene.get("sfx", "pop"),
                "cues": scene.get("cues", []),
                "title": scene.get("title", ""),
                "tag": scene.get("tag", ""),
            }
        )
        scene_wavs.append(norm_wav)
        cursor += total_scene_dur

    narration_wav = out_dir / "narration.wav"
    concat_wavs(scene_wavs, narration_wav)
    final_duration = probe_duration(narration_wav)

    video_cfg = config.get("video", {})
    min_dur = float(video_cfg.get("minDurationSec", 15))
    max_dur = float(video_cfg.get("maxDurationSec", 45))
    if final_duration < min_dur or final_duration > max_dur:
        raise ValueError(
            f"Narration duration {final_duration:.2f}s is outside allowed bounds "
            f"[{min_dur:.0f}s, {max_dur:.0f}s]. Adjust script.json narration length."
        )

    timeline = {
        "title": script.get("title", "CS Short"),
        "slug": script.get("slug", script_path.parent.name),
        "subtitle": script.get("subtitle", ""),
        "voice": voice,
        "totalDuration": round(final_duration, 4),
        "scenes": timeline_scenes,
        "words": all_words,
    }

    timeline_path = out_dir / "timeline.json"
    timeline_path.write_text(json.dumps(timeline, indent=2), encoding="utf-8")
    print(
        f"[tts] Generated {len(scenes)} scenes, {len(all_words)} words, "
        f"{final_duration:.2f}s -> {narration_wav}"
    )


def main() -> None:
    parser = argparse.ArgumentParser(description="Synthesize TTS narration and timeline")
    parser.add_argument("--script", required=True, help="Path to concept script.json")
    parser.add_argument("--out", required=True, help="Output directory for audio & timeline")
    parser.add_argument("--config", default="config.json", help="Path to config.json")
    args = parser.parse_args()

    config = json.loads(Path(args.config).read_text(encoding="utf-8"))
    asyncio.run(build_narration(Path(args.script), Path(args.out), config))


if __name__ == "__main__":
    main()
