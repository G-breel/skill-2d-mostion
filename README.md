# Cartoon 3D Short — skill + channel kit

Skill OpenCode untuk membuat **short 3D kartun vertikal 55–70 detik** (karakter 2D di dunia 3D,
three.js + Remotion), plus kit yang mengunci gaya, angka, dan pipeline render supaya hasilnya
konsisten antar judul dan antar AI.

## Isi repo

| Folder | Isi |
|---|---|
| `skills/cartoon-3d-short/` | `SKILL.md`, references (story, kamera, audio, QA), templates script |
| `channel-kit/` | kontrak produksi, spec gaya/material/render, 4 gate, tools, contoh Pisa 1990 |
| `template/` | project Remotion yang sudah jalan — **salin ini**, jangan bikin dari nol |

## Mulai cepat

```powershell
# 1. skill
Copy-Item .\skills\cartoon-3d-short "$env:USERPROFILE\.config\opencode\skills\" -Recurse -Force

# 2. project baru dari template
robocopy .\template C:\shorts\<slug> /E /XD node_modules out voice .git
cd C:\shorts\<slug>
npm ci
```

Buat `.env` (jangan di-commit):

```
GEMINI_API_KEY=isi-kunci-kamu
```

Buka OpenCode di folder project, lalu:

> Pakai skill `cartoon-3d-short`. Bikin short 3D kartun vertikal tentang **<topik>**, Bahasa Indonesia.
> Ikuti channel-kit dan berhenti di gate 1.

Panduan lengkap: `channel-kit/INSTALL.md`.

## Syarat

Node.js 20+, ffmpeg 7+, Python 3.11+, Google Chrome, Gemini API key (untuk VO).

## Empat gate

1. `sources.md` + naskah 19 baris
2. storyboard 19 shot
3. contact sheet 19 still
4. draft MP4 dengan VO + musik

Jangan render final sebelum gate 4 disetujui.

## Kredit

Teknik tekstur kertas (grain, border cut-out, shadow cut-out) di `channel-kit/snippets/materials.ts`
diadaptasi dari [Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar): kode MIT, dokumentasi
CC BY-NC 4.0 dengan izin pemakaian untuk film. Tidak ada aset atau film demo yang disalin.
