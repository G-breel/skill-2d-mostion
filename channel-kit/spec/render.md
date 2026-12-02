# Render — pipeline yang tidak boleh diubah

## Urutan

```
bundle test → fx_gate (ALL GREEN) → draft (0.35) → review manusia → chunk final (1440×2560) → mux → deliver
```

## 1. Sekali per project

```powershell
npm install
npx tsc --noEmit
```

Cek duplikat dependensi (penyebab efek hilang):

```powershell
npm ls three postprocessing @react-three/postprocessing
```

Harus **satu** salinan `three` dan **satu** `postprocessing`.

## 2. FX gate — wajib sebelum final

```powershell
node scripts/fx_gate.mjs <Comp> out/gate --fx ao,lens,bloom,grade --frames 300,900
```

Gate ini:

- membandingkan still ON vs tiap efek OFF (min 0,5 % piksel berubah),
- membaca log `[FX] <efek> active` (harus ada saat ON, tidak ada saat OFF),
- menulis `out/gate/fx_gate.md`. Harus **ALL GREEN**.

Kalau komponen belum mencetak log, tambahkan di dalam komponen post:

```tsx
useEffect(() => {
  (Object.keys(on) as (keyof Post)[]).forEach((n) => { if (on[n]) console.log(`[FX] ${n} active`); });
}, [on]);
```

## 3. Draft

```powershell
node scripts/render_draft.mjs <Comp> out\draft.mp4 stories\<slug>\voice\voice.wav --scale 0.35 --concurrency 1
```

378×672, crf 20, dengan audio. Ini yang ditonton manusia (gate 4).
**Concurrency 1, selalu.** Di mesin ini 2 worker berebut GPU yang sama: 3,9 s/frame vs 0,7 s/frame.
Setelah musik ada, jangan render ulang — mux ulang saja:

```powershell
ffmpeg -y -i out\draft_silent.mp4 -i out\audio\mix.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 192k -shortest out\draft_music.mp4
```

## 4. Final chunk + resume

```powershell
node scripts/render_chunks.mjs <Comp> out\<slug>.mp4 out\gate out\audio\mix.wav --chunk 250 --concurrency 1
```

- Render **1080×1920 native (scale 1)**, lalu di mux di-upscale lanczos ke **1440×2560** (`--out-size`, default).
- 1.975 frame → 8 chunk. Tiap chunk menulis `out/chunks/*.done`.
- Kalau putus/laptop tidur: jalankan perintah yang sama, chunk selesai dilewati.
- Setelah gabung: cek durasi, FX masih aktif, dan frame uji vs gate (`*_fxcheck.md`).
- Setelan tetap: **h264, crf 16, 192 kbps audio, 30 fps**.
- **Jangan pakai scale 1.3333.** Remotion menolak tinggi non-integer (1920 × 4/3 = 2559,999…).

## 5. Deliver

```powershell
npm run deliver
# atau: node scripts/deliver.mjs out\<slug>.mp4
```

Tujuan: `G:\My Drive\ai video v2\`. Nama file = slug.

## Render hitam / kotak hitam

Gejala: frame hitam total, kotak hitam di tempat objek 3D, atau latar hitam padahal scene ada.
Urutkan pemeriksaan dari yang paling sering:

| # | Penyebab | Perbaikan |
|---|---|---|
| 1 | `<Canvas>` dari react-three-fiber di dalam Remotion | ganti ke `<ThreeCanvas>` dari `@remotion/three`; hanya itu yang mengikuti clock render |
| 2 | `scene.background` kosong + alpha mati | isi `<color attach="background" args={[sky]} />` atau `scene.background` |
| 3 | Tidak ada cahaya | ambient + directional; objek tanpa cahaya = hitam |
| 4 | Flag Chromium ditimpa (`gl: "swiftshader"`, dll) | pakai `_remotion_env.mjs` apa adanya, jangan override `chromiumOptions` |
| 5 | Kamera di dalam geometri / near-far salah | near 0.1, far 200, jarak dari `frame_math.py` |
| 6 | `AbsoluteFill` ber-latar hitam, tidak ada 3D | beri latar scene, jangan andalkan CSS |
| 7 | Dua salinan `postprocessing` | `npm ls postprocessing` harus satu; hapus duplikat |
| 8 | Video ber-alpha dirender H.264 | H.264 tidak punya alpha; isi latar, jangan transparan |
| 9 | `ThreeCanvas` tanpa width/height, atau komposisi 0 px | samakan dengan 1080×1920 |

### Tes 3 detik (lakukan sebelum menyalahkan scene)

Render satu still dengan scene minimal:

```tsx
<ThreeCanvas width={1080} height={1920} camera={{ position: [0, 1, 5], fov: 40 }}>
  <color attach="background" args={["#88a"]} />
  <ambientLight intensity={1} />
  <mesh><boxGeometry /><meshStandardMaterial color="red" /></mesh>
</ThreeCanvas>
```

- Kotak merah terlihat → renderer sehat, bug ada di scene (lampu, kamera, background, aset).
- Tetap hitam → masalah pipeline/flag/versi, bukan scene. Jangan lanjut membangun shot.

### Gerbang otomatis

```powershell
python channel-kit/tools/frame_probe.py out\sheet        # 19 still
python channel-kit/tools/frame_probe.py out\draft.mp4 --samples 12
```

`HITAM` = ≥ 40 % piksel mendekati nol. `KOSONG` = variasi hampir nol. Satu frame bermasalah =
jangan render final.

## Jangan

- **Jangan** `npx remotion render` langsung: tidak ada gate, tidak ada cek FX, resolusi salah.
- Jangan pakai scale 4/3; render 1080 lalu upscale di mux.
- Jangan menaikkan concurrency di mesin ini — 2 worker **lebih lambat** (lihat catatan di bawah).
- Jangan menganggap render "selesai" tanpa `_fxcheck.md` hijau.

## Catatan mesin (Windows)

- **Concurrency 1.** Diukur pada mesin ini (shot keramaian, frame 300+): **0,68 s/frame** dengan
  1 worker, **3,86 s/frame** dengan 2 worker. Dua Chrome berebut GPU/RAM yang sama.
- 1.975 frame @ 1080×1920: **±22 menit** (1 worker). Render 1440 native: 1,81 s/frame → ±60 menit.
- Kalau PowerShell gagal start dengan `800705af`, itu RAM/handle habis: tutup render lain, ulangi.
- Jangan menjalankan dua render (draft + final) bersamaan.
- Ukur sendiri sebelum menebak: `node scripts/bench.mjs <Comp> --frames 40 --from 300 --scale 1`.

## Kalau harus melepas mesin

`colab/render_colab.ipynb` merender di Colab CPU: chunk 100 frame, backup tiap chunk ke Drive,
jadi sesi yang putus bisa dilanjutkan. Perkiraan 2–4 jam di Colab gratis (GPU tidak membantu WebGL);
lokal ±22 menit, jadi Colab hanya untuk melepas mesin.
Baca `colab/README.md` untuk langkah dan angka waktunya.
