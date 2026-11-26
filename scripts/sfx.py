#!/usr/bin/env python3
"""
Synthesize subtle procedural sound effects (pop, chime, reject, complete)
aligned to scene starts and cue points in timeline.json.
Pure Python standard library — zero external audio assets required.
"""

import argparse
import json
import math
import struct
import wave
from pathlib import Path

SAMPLE_RATE = 44100


def env_percussive(t: float, attack: float, decay: float) -> float:
    if t < 0:
        return 0.0
    if t < attack:
        return t / max(attack, 1e-6)
    return math.exp(-(t - attack) / max(decay, 1e-6))


def synth_pop(duration: float = 0.12) -> list[float]:
    n = int(duration * SAMPLE_RATE)
    out = []
    for i in range(n):
        t = i / SAMPLE_RATE
        freq = 320.0 + 260.0 * math.exp(-t * 28.0)
        amp = 0.28 * env_percussive(t, 0.004, 0.032)
        out.append(amp * math.sin(2.0 * math.pi * freq * t))
    return out


def synth_chime(duration: float = 0.28) -> list[float]:
    n = int(duration * SAMPLE_RATE)
    out = []
    for i in range(n):
        t = i / SAMPLE_RATE
        amp = 0.22 * env_percussive(t, 0.006, 0.095)
        sig = (
            0.65 * math.sin(2.0 * math.pi * 587.33 * t)
            + 0.35 * math.sin(2.0 * math.pi * 880.00 * t)
        )
        out.append(amp * sig)
    return out


def synth_reject(duration: float = 0.18) -> list[float]:
    n = int(duration * SAMPLE_RATE)
    out = []
    for i in range(n):
        t = i / SAMPLE_RATE
        freq = 210.0 - 70.0 * (t / duration)
        amp = 0.24 * env_percussive(t, 0.005, 0.055)
        out.append(amp * math.sin(2.0 * math.pi * freq * t))
    return out


def synth_complete(duration: float = 0.55) -> list[float]:
    n = int(duration * SAMPLE_RATE)
    freqs = (523.25, 659.25, 783.99, 1046.50)
    out = []
    for i in range(n):
        t = i / SAMPLE_RATE
        val = 0.0
        for idx, f in enumerate(freqs):
            delay = idx * 0.035
            if t >= delay:
                lt = t - delay
                val += 0.11 * env_percussive(lt, 0.008, 0.18) * math.sin(2.0 * math.pi * f * lt)
        out.append(val)
    return out


GENERATORS = {
    "pop": synth_pop,
    "chime": synth_chime,
    "reject": synth_reject,
    "complete": synth_complete,
}


def mix_into(buf: list[float], samples: list[float], start_sec: float, gain: float) -> None:
    offset = int(start_sec * SAMPLE_RATE)
    for i, s in enumerate(samples):
        idx = offset + i
        if 0 <= idx < len(buf):
            buf[idx] += s * gain


def build_sfx(timeline_path: Path, out_wav: Path, volume: float) -> None:
    timeline = json.loads(timeline_path.read_text(encoding="utf-8"))
    total_dur = float(timeline["totalDuration"])
    total_samples = int(math.ceil(total_dur * SAMPLE_RATE))
    buf = [0.0] * total_samples

    cache = {name: fn() for name, fn in GENERATORS.items()}

    for scene in timeline.get("scenes", []):
        sfx_name = scene.get("sfx", "pop")
        if sfx_name in cache:
            mix_into(buf, cache[sfx_name], float(scene["start"]), volume)

        for cue in scene.get("cues", []):
            cue_sfx = cue.get("sfx")
            if cue_sfx in cache:
                rel = float(cue.get("at", 0.0))
                abs_t = float(scene["start"]) + rel * float(scene["duration"])
                mix_into(buf, cache[cue_sfx], abs_t, volume * 0.9)

    out_wav.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(out_wav), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        frames = bytearray()
        for sample in buf:
            clamped = max(-0.95, min(0.95, sample))
            val = int(clamped * 32767)
            frames.extend(struct.pack("<hh", val, val))
        wf.writeframes(bytes(frames))

    print(f"[sfx] Synthesized {total_dur:.2f}s SFX track -> {out_wav}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Synthesize procedural SFX track")
    parser.add_argument("--timeline", required=True, help="Path to timeline.json")
    parser.add_argument("--out", required=True, help="Output sfx.wav path")
    parser.add_argument("--config", default="config.json", help="Path to config.json")
    args = parser.parse_args()

    config = json.loads(Path(args.config).read_text(encoding="utf-8"))
    volume = float(config.get("style", {}).get("sfxVolume", 0.18))
    build_sfx(Path(args.timeline), Path(args.out), volume)


if __name__ == "__main__":
    main()
