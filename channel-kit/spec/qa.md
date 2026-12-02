# QA — checklist lulus/gagal

Nilai dengan angka, bukan "kayaknya oke". Kalau ada satu FAIL, jangan lanjut gate berikutnya.

## Gate 1 — naskah

| Cek | Lulus |
|---|---|
| Jumlah baris narasi | 19 (±1) |
| Total kata | 190–240 |
| Kata per baris | 8–14 |
| Digit di kolom narasi | **0** (semua angka ditulis penuh) |
| Baris di `sources.md` | ≥ 12, semua angka narasi tercakup |
| Jargon | 0 (underexcavation, konsolidasi, dsb) |
| Kalimat penutup membalik | ya |
| Tanda seru | 0 |

## Gate 2 — storyboard (`THUMBS.md`)

Tiap shot wajib punya 5 kolom: **penonton harus lihat apa**, ukuran subjek, sudut, aksi, cahaya.
Shot tanpa "harus lihat apa" = shot yang akan gagal.

## Gate 3 — 19 still

Jalankan dulu:

```powershell
python channel-kit/tools/frame_probe.py out\sheet
```

Satu frame `HITAM` atau `KOSONG` = gate gagal, tanpa diskusi.

Tekstur (lihat `spec/materials.md`):

- Tiga permukaan terbesar di tiap shot punya mottling + grain yang terlihat di 100 % zoom.
- Di 25 % zoom tekstur tidak jadi bintik berisik; kamera bergerak tidak menimbulkan shimmer.
- Karakter/kartu: border putih + edge kardus + grain, shadow mengikuti bentuk potongan.

Per shot:

- [ ] Subjek utama **utuh** (tidak terpotong tepi) kecuali sengaja.
- [ ] Subjek mengisi 55–75 % tinggi (karakter) / 80–85 % lebar (kartu, baris ahli).
- [ ] Jarak kamera dicek dengan `frame_math.py`, bukan ditebak.
- [ ] Horizon di sepertiga bawah; tidak ada langit kosong > 50 % frame.
- [ ] Tidak ada prop mengambang (bayangan ada, kaki menyentuh tanah).
- [ ] Terbaca di 200 px: siluet subjek dikenali tanpa melihat detail.
- [ ] Satu aksen warna; sisanya netral.
- [ ] Wajah karakter terlihat (mata + mulut), ekspresi sesuai beat.

## Gate 4 — draft

- [ ] Durasi 60–66 s; frame terakhir = akhir kalimat.
- [ ] Semua 19 beat muncul, tidak ada beat terlewat.
- [ ] Jeda antar baris ≤ 0,35 s (tidak ada dead air).
- [ ] VO jelas di atas musik; musik tidak menutupi konsonan.
- [ ] Drop musik tepat sebelum kalimat penutup.
- [ ] Tidak ada teks di dalam gambar.

## Final

| Cek | Lulus |
|---|---|
| Resolusi | 1440×2560 |
| fps | 30 |
| Durasi | sama dengan draft ±0,2 s |
| Loudness | −15 ± 0,5 LUFS |
| True peak | ≤ −1,0 dBTP |
| `_fxcheck.md` | ALL GREEN |
| Audio | AAC 192 kbps, tidak ada klik di awal/akhir |
| Lokasi | `G:\My Drive\ai video v2\<slug>.mp4` |

## Mode kegagalan yang sudah pernah terjadi

| Gejala | Penyebab | Cek yang menangkap |
|---|---|---|
| Kamera di dalam menara | vfov 26 di portrait (horizontal 15°) | `frame_math.py` + Gate 3 |
| Kartu terlihat ditempel | kartu di ruang kamera | prop harus di dunia (easel) |
| Wajah karakter tidak terbaca | shot terlalu jauh / terlalu kecil | subjek 55–75 % tinggi |
| Pacing 99 s | jeda TTS | `vo_tighten` + tempo 1.25 |
| Musik menenggelamkan VO | tanpa duck | LUFS stem + Gate 4 |
| Efek hilang di final | duplikat `postprocessing` / tanpa gate | `fx_gate` + `_fxcheck.md` |
| Shell gagal `800705af` | RAM habis (2 render bersamaan) | concurrency 2, satu render |
| Render putus di tengah | sesi panjang | `render_chunks.mjs` resume |
