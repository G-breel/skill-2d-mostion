# Kontrak Produksi — Short 3D Kartun Vertikal

Kamu membuat **satu** short 3D kartun vertikal (9:16) untuk channel ini.
Baca berurutan, jangan lompat:

1. `tokens.json` — semua angka pasti
2. `spec/story.md` — struktur cerita + aturan narasi
3. `spec/style.md` — Alkitab visual (palet, proporsi, kamera, cahaya)
4. `spec/audio.md` — VO, musik, loudness
5. `spec/render.md` — pipeline render
6. `spec/qa.md` — checklist kelulusan

Contoh yang sudah jadi: `examples/pisa-1990.md` (baca ini untuk melihat keputusan nyata dan alasannya).

---

## Yang kamu hasilkan

Satu video 55–70 detik, 1080×1920 @ 30 fps, tiga.js + Remotion, gaya **paper diorama**,
narasi **Bahasa Indonesia**, VO Gemini TTS `Fola`, musik orisinal sintetis, tanpa caption di dalam gambar.

## 10 aturan keras

1. **Durasi** 60–66 s setelah pengetatan VO; **19 beat**; **190–240 kata** narasi.
2. **Formula B** (pilihan aneh yang ternyata benar): hook → setup → taruhan → diejek → gagal → ide gila → trik → hasil → deadpan.
3. **Setiap fakta** punya baris bernomor di `sources.md`. Angka di narasi **diucapkan penuh** ("sembilan ratus ton"), bukan digit.
4. **Tanpa** caption, label, angka di layar, atau title card di dalam video.
5. **Kamera portrait**: vfov 40–46 untuk shot yang menampilkan kaki menara/wide. Hitung jarak dengan `tools/frame_math.py`. **Jangan menebak jarak.**
6. **Ukuran subjek** jadi patokan, bukan "kamera dekat": karakter 2,16 m, kartu 2,5 m, menara 10,4 m (model), gerbang 5,5 m.
7. **Karakter** = paper cutout 2,16 m: badan karton, wajah ekspresif, kaki garis. Bukan manusia 3D.
8. **VO**: `gemini_tts.py` → `vo_tighten.py` → `trim_voice.py --tempo 1.25` → `words.json` → `beats.json`.
9. **Mix**: −15 LUFS, true peak ≤ −1,0 dBTP, musik di-duck −5,5 dB saat bicara.
10. **Final** 1440×2560 hanya lewat `render_chunks.mjs` setelah `fx_gate.md` **ALL GREEN**. Render 1080 native, upscale lanczos saat mux, **concurrency 1**. Jangan pernah `npx remotion render` langsung.
11. **Di Remotion, jangan pakai `<Canvas>`** — selalu `<ThreeCanvas>` dari `@remotion/three`. Scene wajib punya `background` dan cahaya. Frame hitam/kotak hitam = gate gagal, bukan "nanti diperbaiki di edit".
12. **Tidak ada permukaan polos.** Permukaan > 0,5 m² wajib punya mottling + grain (`spec/materials.md`, `snippets/materials.ts`). Karakter tetap 2D, tapi wajib border kertas + grain + shadow cut-out.

## 4 gate persetujuan (berhenti, tanya, tunggu)

| Gate | Yang ditunjukkan | Jangan lanjut sebelum |
|---|---|---|
| 1 | `sources.md` + `SCRIPT.md` (tabel 19 baris) | user bilang setuju |
| 2 | `THUMBS.md` (19 shot + "penonton harus lihat") | user bilang setuju |
| 3 | contact sheet 19 still dari komposisi | semua shot terbaca |
| 4 | draft MP4 dengan VO + musik | user setuju sebelum final |

## Larangan

- Mengarang fakta, angka, kutipan, atau sumber.
- Mengubah teks narasi untuk memperbaiki pacing (pakai `vo_tighten.py`).
- Render final saat gate belum hijau.
- Menaruh hasil di folder selain `G:\My Drive\ai video v2`.
- Menambah caption/label untuk "menjelaskan" shot yang gagal — perbaiki shot-nya.
