# Pasang kit di komputer lain

Paket ini berisi tiga hal: **skill**, **channel-kit**, dan **project template**. Tanpa template,
AI akan membuat project dari nol — itu sumber render hitam.

## 1. Prasyarat

| Tool | Versi | Cek |
|---|---|---|
| Node.js | 20+ | `node -v` |
| ffmpeg | 7+ | `ffmpeg -version` |
| Python | 3.11+ | `python --version` |
| Google Chrome | terbaru | `chrome://version` |
| Gemini API key | — | untuk VO |

## 2. Ekstrak

```powershell
Expand-Archive cartoon-short-kit.zip C:\shorts\cartoon-kit
```

Struktur:

```
C:\shorts\cartoon-kit\
  INSTALL.md
  skill\cartoon-3d-short\
  channel-kit\
  template\            <- project Remotion yang sudah jalan
```

## 3. Pasang skill

Salin folder skill ke folder skill OpenCode:

```powershell
New-Item -ItemType Directory -Force "$env:USERPROFILE\.config\opencode\skills" | Out-Null
Copy-Item "C:\shorts\cartoon-kit\skill\cartoon-3d-short" "$env:USERPROFILE\.config\opencode\skills\" -Recurse -Force
```

## 4. Perbaiki tiga path

Buka `C:\shorts\cartoon-kit\skill\cartoon-3d-short\SKILL.md`:

- `C:\Users\breel\Documents\ai video\ai conten v2\channel-kit\AGENTS.md`
  → `C:\shorts\cartoon-kit\channel-kit\AGENTS.md`

Buka `C:\shorts\cartoon-kit\channel-kit\README.md`:

- `robocopy C:\shorts\pisa ...` → `robocopy C:\shorts\cartoon-kit\template ...`

Buka `C:\shorts\cartoon-kit\channel-kit\AGENTS.md`:

- `G:\My Drive\ai video v2` → folder Drive kamu (atau `C:\shorts\out` kalau belum ada Drive).

## 5. Buat project baru

```powershell
robocopy C:\shorts\cartoon-kit\template C:\shorts\<slug> /E /XD node_modules out voice .git
cd C:\shorts\<slug>
npm ci
```

Buat `.env` (jangan di-commit):

```
GEMINI_API_KEY=isi-kunci-kamu
```

## 6. Mulai

Buka OpenCode **di folder project** (`C:\shorts\<slug>`), lalu tulis:

> Pakai skill `cartoon-3d-short`. Bikin short 3D kartun vertikal tentang **<topik>**, Bahasa Indonesia.
> Ikuti channel-kit dan berhenti di gate 1.

AI akan berhenti empat kali:

| Gate | Yang kamu putuskan |
|---|---|
| 1 | sumber + naskah 19 baris |
| 2 | storyboard 19 shot |
| 3 | contact sheet 19 still |
| 4 | draft MP4 dengan VO + musik |

Jangan suruh lanjut sebelum kamu setuju di tiap gate.

## 7. Kalau macet

- Render hitam/kotak hitam → `channel-kit/spec/render.md` bagian "Render hitam".
- Render terasa lama → pastikan **concurrency 1**, lalu ukur:
  `node scripts/bench.mjs <Comp> --frames 40 --from 300 --scale 1`.
- Project baru terasa berbeda → `python channel-kit\tools\kit_check.py .`
- Resolusi/durasi/audio salah → `python channel-kit\tools\kit_check.py out\<slug>.mp4 --final`.
