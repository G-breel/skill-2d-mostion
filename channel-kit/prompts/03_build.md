# 03 — Bangun (gate 3)

Tempel setelah storyboard disetujui.

---

Bangun di `C:\shorts\<folder>` mengikuti `spec/style.md`. Urutannya **jangan dibalik**.

## 1. VO dulu (mengunci waktu)

```powershell
python scripts/gemini_tts.py --text-file vo.txt --out voice/raw.wav --no-style
python scripts/words_from_voice.py voice/raw.wav voice/words_raw.json --language id
python scripts/vo_tighten.py voice --gap 0.05 --stop 0.10 --tail 0.35
python scripts/trim_voice.py voice/raw_tight.wav voice/words_tight.json voice/final --line 0.22 --word 0.12 --tempo 1.25
```

Tulis hasil ke `voice/voice.wav` + `voice/words.json`, lalu `beats.json` (19 beat, frame @30 fps).
Durasi harus 60–66 s; kalau tidak, **perbaiki pengetatan**, jangan ubah naskah.

## 2. Set + karakter + kartu

- `set.ts` — dunia, prop, empat preset cahaya. Semua prop di dunia, bukan di kamera.
- `cast.ts` — paper cutout 2,16 m, 6–8 ekspresi.
- `cards.ts` — kartu kertas di easel, bukan menempel lensa.
- `kit.ts` — langit + IBL buatan sendiri.

## 3. Shot

- `shots.ts` — 19 shot. Jarak kamera dari `frame_math.py`; tulis angkanya di komentar.
- `Pisa.tsx` → ganti nama komposisi `<Title>Short`, daftarkan di `Root.tsx` (1080×1920, 30 fps).
- Post chain + log `[FX] <efek> active`.

## 4. Periksa

```powershell
npx tsc --noEmit
node scripts/pisa-sheet.mjs out/sheet 0.34 1-19
```

Buat contact sheet dari 19 still dan **nilai tiap shot** dengan checklist `spec/qa.md` Gate 3.
Jangan menilai dari contact sheet kecil: buka minimal 3 frame ukuran penuh.

## 5. Sebelum berhenti

- Tulis daftar shot yang belum lulus + penyebabnya (pakai `spec/qa.md` mode kegagalan).
- **Berhenti. Minta persetujuan gate 3.**
