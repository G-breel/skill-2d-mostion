# Render di Colab

`render_colab.ipynb` merender project ini di Colab CPU dengan **resume antar-sesi**.

## Kapan masuk akal

| Situasi | Colab? |
|---|---|
| Laptop mau dibebaskan / ditinggal tidur | ya |
| Butuh cepat | tidak — lokal ±22 menit, Colab ±2–4 jam |
| Berharap GPU mempercepat | tidak — GPU tidak dipakai WebGL headless |
| Sesi sering putus | ya, karena chunk 100 frame + backup Drive |
| Ingin hasil identik dengan lokal | ya, encoder & gate sama |

Colab gratis ±2 vCPU. GPU T4 tidak membantu three.js/Chrome; Chrome tetap software rendering
(SwiftShader). Colab Pro menambah vCPU (bukan GPU untuk WebGL), jadi bisa ±2× lebih cepat.

## Langkah

1. Di Windows, bungkus project **tanpa** `node_modules`, `out/chunks`, `.git`:

```powershell
tar -czf C:\shorts\pisa-colab.tgz -C C:\shorts\pisa --exclude node_modules --exclude out/chunks --exclude .git .
```

2. Upload `pisa-colab.tgz` ke Google Drive.
3. Buka `render_colab.ipynb` di Colab, jalankan cell 1–6.
4. Kalau sesi putus: mount Drive lagi, jalankan cell 5 lagi. Chunk yang sudah ada dipulihkan
   dari `MyDrive/pisa-chunks`.
5. Hasil otomatis disalin ke `MyDrive/ai video v2/<slug>.mp4` oleh cell 6 — tapi **cek dulu**
   `_fxcheck.md` (cell render mencetaknya di akhir).

## Yang harus diperiksa sebelum percaya

```bash
cat out/pisa-1990_fxcheck.md      # harus ALL GREEN
```

Kalau gate membandingkan still Windows vs render Linux dan angkanya meleset, itu perbedaan
driver/AA, bukan efek hilang. Lihat nilai `mean |d|`: selama jarak ke still ON lebih kecil
daripada ke still OFF, efeknya ada.

## Biaya waktu (1080x1920 native, upscale saat mux, chunk 100, concurrency 1)

| Mesin | Per frame | 1.975 frame |
|---|---|---|
| Laptop ini (1 worker, diukur) | ±0,7 s | ±22 menit |
| Laptop ini (2 worker, diukur) | ±3,9 s | ±127 menit — jangan |
| Colab gratis (perkiraan) | ±4–8 s | ±2–4 jam |
| Colab Pro (perkiraan) | ±2–4 s | ±1–2 jam |

Angka Colab adalah perkiraan (belum dijalankan); yang menentukan CPU single-core dan software WebGL.
Jangan naikkan concurrency di Colab: 2 vCPU, dua Chrome saling menghabisi.

## Alternatif yang lebih cepat dari Colab

VM CPU 8 vCPU (Hetzner/RunPod CPU/Lightsail) dengan notebook yang sama: ±20–40 menit,
tanpa batas sesi 12 jam. Lebih mahal sedikit, tapi tidak perlu mengawasi tab.
