#!/usr/bin/env python
"""Gemini TTS voice-over for cartoon-3d-short.

Model: gemini-3.8-flash-tts (default voice Fola). Writes a 48 kHz mono wav,
the format mix.py expects. One steady narrator tone, no staging pauses.

Usage (plain `python`, never `python -I` - it needs to import local helpers):
  python scripts/gemini_tts.py --text-file stories/<slug>/vo.txt --out voice/voice.wav
  python scripts/gemini_tts.py --text "Seventy-four soldiers..." --out voice/voice.wav --voice Fola
  python scripts/gemini_tts.py --text-file stories/<slug>/vo.txt --dry   # words, seconds, no API call

Key: GEMINI_API_KEY from the environment, else from .env in the project root.
Never commit the key.
"""
from __future__ import annotations

import argparse
import mimetypes
import os
import re
import shutil
import struct
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

DEFAULT_MODEL = "gemini-3.8-flash-tts"
DEFAULT_VOICE = "Fola"
DEFAULT_STYLE = (
    "Read as one calm, steady narrator. Keep the same tone from the first word to "
    "the last. Flow continuously: no long pauses, no dramatic delivery, no "
    "sentence-by-sentence reset. Neutral warm voice, clear consonants."
)
WORDS_PER_SECOND = 3.7


def load_key(root: Path) -> str:
    key = os.environ.get("GEMINI_API_KEY", "").strip()
    if key:
        return key
    env = root / ".env"
    if env.exists():
        for line in env.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if line.startswith("GEMINI_API_KEY"):
                return line.split("=", 1)[1].strip().strip("\"'")
    sys.exit(
        "GEMINI_API_KEY not found. Set it in the environment, or put "
        "GEMINI_API_KEY=... in .env at the project root."
    )


def clean_text(raw: str) -> str:
    """Strip markdown scaffolding so the narrator never reads a heading."""
    text = raw
    # narration table (| # | beat | narration | shot |) -> narration column only
    rows = re.findall(r"^\|\s*\d+\s*\|([^|\n]*)\|([^|\n]*)\|", text, re.M)
    if rows:
        lines = []
        for _beat, narasi in rows:
            line = narasi.strip().strip("*").strip()
            if not line:
                continue
            lines.append(line if line[-1] in ".!?:,;" else line + ".")
        return " ".join(lines)
    # keep only the narration block if the file carries a preamble
    m = re.search(r"^#{1,6}\s*(?:narration|voice[- ]?over|vo|script)\b.*$", text, re.I | re.M)
    if m:
        text = text[m.end():]
        nxt = re.search(r"^#{1,3}\s", text, re.M)
        if nxt:
            text = text[: nxt.start()]
    text = re.sub(r"^#{1,6}\s*", "", text, flags=re.M)
    text = re.sub(r"\*\*(.+?)\*\*", r"\1", text)
    text = re.sub(r"[*_`>]", "", text)
    text = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", text)
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\n{2,}", "\n", text)
    return text.strip()


def parse_mime(mime_type: str) -> tuple[int, int]:
    bits, rate = 16, 24000
    for part in mime_type.split(";"):
        part = part.strip()
        if part.lower().startswith("rate="):
            try:
                rate = int(part.split("=", 1)[1])
            except ValueError:
                pass
        elif part.startswith("audio/L"):
            try:
                bits = int(part.split("L", 1)[1])
            except ValueError:
                pass
    return bits, rate


def wav_header(pcm: bytes, bits: int, rate: int) -> bytes:
    data_size = len(pcm)
    block_align = bits // 8
    chunk_size = 36 + data_size
    return struct.pack(
        "<4sI4s4sIHHIIHH4sI",
        b"RIFF", chunk_size, b"WAVE", b"fmt ", 16, 1, 1, rate,
        rate * block_align, block_align, bits, b"data", data_size,
    ) + pcm


def ffmpeg_to_wav(src: Path, dst: Path, rate: int) -> None:
    if shutil.which("ffmpeg") is None:
        sys.exit("ffmpeg not on PATH; needed to normalise the voice to 48 kHz mono.")
    dst.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        "ffmpeg", "-y", "-v", "error", "-i", str(src),
        "-ac", "1", "-ar", str(rate), "-c:a", "pcm_s16le", str(dst),
    ]
    subprocess.run(cmd, check=True)


def synth(text: str, out: Path, model: str, voice: str, style: str, rate: int) -> Path:
    from google import genai
    from google.genai import types

    client = genai.Client(
        api_key=load_key(Path.cwd()),
        http_options=types.HttpOptions(api_version="v1beta"),
    )
    prompt = f"{style}\n\n## Transcript:\n{text}" if style.strip() else text
    contents = [
        types.Content(
            role="user",
            parts=[types.Part.from_text(text=prompt)],
        )
    ]
    config = types.GenerateContentConfig(
        temperature=1,
        response_modalities=["audio"],
        speech_config=types.SpeechConfig(
            voice_config=types.VoiceConfig(
                prebuilt_voice_config=types.PrebuiltVoiceConfig(voice_name=voice)
            )
        ),
    )

    audio = bytearray()
    mime_type = ""
    import time

    attempts = int(os.environ.get("GEMINI_TTS_RETRIES", "6"))
    delay = 4.0
    for attempt in range(1, attempts + 1):
        try:
            audio.clear()
            for chunk in client.models.generate_content_stream(
                model=model, contents=contents, config=config
            ):
                if not chunk.parts:
                    continue
                part = chunk.parts[0]
                if part.inline_data and part.inline_data.data:
                    audio.extend(part.inline_data.data)
                    mime_type = part.inline_data.mime_type or mime_type
                elif chunk.text:
                    print(chunk.text, end="", flush=True)
            if audio:
                break
            raise RuntimeError("empty response")
        except Exception as exc:  # 503 high demand, transient network
            if attempt == attempts:
                raise
            print(f"\n[retry {attempt}/{attempts - 1}] {type(exc).__name__}: {str(exc)[:120]} - waiting {delay:.0f}s")
            time.sleep(delay)
            delay = min(delay * 2, 60)

    if not audio:
        sys.exit("No audio returned by the model.")

    tmpdir = Path(tempfile.mkdtemp(prefix="gemini_tts_"))
    try:
        if "wav" in (mime_type or "").lower():
            raw = tmpdir / "raw.wav"
            raw.write_bytes(bytes(audio))
        else:
            bits, src_rate = parse_mime(mime_type or "audio/L16;rate=24000")
            raw = tmpdir / "raw.wav"
            raw.write_bytes(wav_header(bytes(audio), bits, src_rate))
        ffmpeg_to_wav(raw, out, rate)
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)
    return out


def report(path: Path) -> None:
    with wave.open(str(path), "rb") as w:
        frames, rate = w.getnframes(), w.getframerate()
    print(f"{path}  {frames / rate:.2f} s  {rate} Hz  {w.getnchannels()} ch")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--text")
    ap.add_argument("--text-file")
    ap.add_argument("--out", default="voice/voice.wav")
    ap.add_argument("--voice", default=DEFAULT_VOICE)
    ap.add_argument("--model", default=DEFAULT_MODEL)
    ap.add_argument("--style", default=DEFAULT_STYLE)
    ap.add_argument("--no-style", action="store_true", help="send the transcript only (no style prompt)")
    ap.add_argument("--rate", type=int, default=48000)
    ap.add_argument("--dry", action="store_true", help="count words and estimate length only")
    args = ap.parse_args()

    if args.text_file:
        raw = Path(args.text_file).read_text(encoding="utf-8")
    elif args.text:
        raw = args.text
    else:
        sys.exit("Give --text or --text-file.")

    text = clean_text(raw)
    words = len(text.split())
    print(f"{words} words  ~{words / WORDS_PER_SECOND:.1f} s at {WORDS_PER_SECOND} w/s  model={args.model} voice={args.voice}")
    if args.dry:
        print(text)
        return

    style = "" if args.no_style else args.style
    out = synth(text, Path(args.out), args.model, args.voice, style, args.rate)
    report(out)
    print("next: python scripts/words_from_voice.py " + str(out))


if __name__ == "__main__":
    main()
