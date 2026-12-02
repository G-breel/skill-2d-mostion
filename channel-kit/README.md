# Channel Kit — short 3D kartun (Pisa-style)

Tujuan folder ini: **judul baru, AI lain, hasil tetap sama**. Semua angka, aturan visual, urutan
kerja, dan titik pemeriksaan ada di sini. AI tidak perlu menebak, dan kamu tidak perlu menjelaskan
ulang dari nol setiap kali.

## Isi

| File | Untuk siapa | Isi |
|---|---|---|
| `AGENTS.md` | AI | kontrak + 10 aturan keras + 4 gate |
| `tokens.json` | AI | angka pasti (kanvas, durasi, palet, kamera, audio, render) |
| `spec/story.md` | AI | Formula B, 19 beat, aturan narasi |
| `spec/style.md` | AI | Alkitab visual: palet, proporsi, kamera, cahaya, prop |
| `spec/audio.md` | AI | rantai VO Gemini, skor, loudness |
| `spec/render.md` | AI | pipeline + chunk render + delivery |
| `spec/qa.md` | AI | checklist lulus/gagal |
| `prompts/*.md` | kamu | prompt siap tempel per tahap |
| `tools/frame_math.py` | AI | hitung jarak kamera dari ukuran subjek |
| `tools/kit_check.py` | kamu/AI | periksa project baru terhadap kontrak |
| `tools/frame_probe.py` | kamu/AI | deteksi frame hitam / kosong / gelap |
| `spec/materials.md` | AI | aturan tekstur: tidak ada permukaan polos |
| `snippets/materials.ts` | AI | kode siap salin: grain, mottling, border kertas, shadow cut-out |
| `colab/` | kamu | notebook render Colab + estimasi waktu (resume via Drive) |
| `examples/pisa-1990.md` | AI | contoh nyata: keputusan + alasan |

## Mulai video baru (5 langkah)

1. **Salin project** (jangan mulai dari nol):

```powershell
robocopy C:\shorts\pisa C:\shorts\<slug> /E /XD node_modules out voice .git
```

> **Jangan pernah menyuruh AI "buat project Remotion baru".** Itu sumber render hitam/kotak hitam:
> AI menulis `<Canvas>` biasa, tanpa background, tanpa lampu, lalu render tanpa env script.
> Selalu salin project yang sudah jalan, lalu ganti isi cerita + set + shot.

 lalu ganti nama: folder `src/videos/pisa-1990` → `src/videos/<slug>`, `PisaShort` → `<Title>Short`,
 `slug` di `stories/`. `node_modules` tidak disalin — jalankan `npm install` sekali di folder baru.

2. **Buka AI lain** (Claude Code / Codex / Gemini CLI / Cursor) di folder project baru.
   Tempel pesan pembuka dari `prompts/00_starter.md`, ganti `<JUDUL>`.

3. **Gate 1** — AI meneliti, menulis `sources.md` + `SCRIPT.md`. Kamu setujui atau revisi.
4. **Gate 2–3** — storyboard, lalu 19 still. Kamu lihat, bukan AI yang menilai sendiri.
5. **Gate 4** — draft dengan VO + musik. Setelah oke: final chunk + kirim ke Drive.

## Pesan pembuka (ringkas)

```
Kamu membuat satu short 3D kartun vertikal untuk channel ini.
Baca berurutan: channel-kit/AGENTS.md, tokens.json, spec/story.md, spec/style.md,
spec/audio.md, spec/render.md, spec/qa.md, examples/pisa-1990.md.
Judul baru: "<JUDUL>".
Mulai dari gate 1 (sumber + script 19 baris). Jangan menulis kode 3D sebelum saya setujui gate 1.
```

## Yang membuat hasil konsisten

- **Angka, bukan rasa.** `tokens.json` mengunci durasi, kata, FOV, jarak, LUFS, dimensi final.
- **Subjek → jarak kamera.** `tools/frame_math.py` menghapus bug terbesar: kamera masuk ke dalam menara.
- **Gate manusia.** AI tidak boleh menilai sendiri bahwa shot "sudah terbaca".
- **Satu pipeline render.** `render_chunks.mjs` + FX gate; tidak ada jalan pintas.
- **Contoh nyata.** `examples/pisa-1990.md` mencatat 12 keputusan yang tidak obvious dan alasannya.

## Perawatan

Kalau kamu mengubah selera (palet, tempo, gaya musik), ubah **`tokens.json` + spec terkait**, lalu
jalankan `python tools/kit_check.py <project>` pada video berikutnya. Jangan biarkan aturan hanya
hidup di kepala satu AI.
