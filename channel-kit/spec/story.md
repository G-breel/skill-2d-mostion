# Cerita — Formula B, 19 beat

Formula B = **pilihan aneh yang ternyata benar**. Penonton harus sempat berpikir "ini ide gila",
lalu di akhir terbukti itu justru satu-satunya cara yang berhasil.

## Peta 19 beat (acuan Pisa 1990)

| # | Fungsi | Isi | Yang berubah di layar |
|---|---|---|---|
| 1 | hook | aksi aneh + objek terkenal | alat kerja menyentuh tanah |
| 2 | setup | masalah lama yang memburuk | tanah/lapisan, kemiringan |
| 3 | inciting | bencana di tempat lain yang memicu | sesuatu runtuh |
| 4 | stakes | uang/penonton hilang, ditutup | kerumunan pergi |
| 5 | mocked | pejabat marah | satu karakter meledak |
| 6 | mocked | model komputer bilang mustahil | garis kritis di badan objek |
| 7 | mocked | komite besar, hasil kecil | baris ahli → penggaris |
| 8 | gagal 1 | percobaan pertama ditolak kenyataan | alat/prop muncul lalu mati |
| 9 | gagal 2 | percobaan kedua, tambalan | beban digantung |
| 10 | gagal 2b | berhasil, tapi sementara | bergerak sedikit |
| 11 | aneh | berlatih di atas ketiadaan | objek tanpa subjek |
| 12 | aneh | kelewatan | ambles |
| 13 | aneh | butuh waktu lama untuk tenang | kalender/angka waktu |
| 14 | trik | prinsipnya dijelaskan | potongan melintang |
| 15 | trik | skalanya kecil dan banyak | barisan lubang/sedotan |
| 16 | hasil | angka kemenangan + posisi lama | penggaris naik |
| 17 | hasil | masih kurang sempurna | wide, tetap miring |
| 18 | hasil | bergerak sendiri, bonus | gerak halus |
| 19 | deadpan | balik fakta: cacat = penyelamat | tahan di objek |

## Aturan narasi (terukur)

- **190–240 kata** total, **±11–12 kata per baris**, 19 baris.
- **Satu ide per baris.** Kalau ada "dan" yang menyambung dua ide, pecah.
- **Angka ditulis penuh**: "empat puluh lima sentimeter", bukan "45 cm".
- **Tanpa jargon** (underexcavation, konsolidasi, dsb). Penonton yang menyebutnya di komentar.
- **Tanpa CTA, sapaan, atau "selamat datang"**.
- **Deadpan**: tanpa tanda seru, tanpa "wow", tanpa kata "gila" sebagai penilaian.
  Lucunya datang dari fakta + jeda, bukan dari lelucon yang ditulis.
- **Setiap baris harus bisa difilmkan**: ada satu hal yang berubah di layar.
- **Kalimat terakhir membalik** cara pandang: cacat yang jadi penyelamat, kegagalan yang jadi kunci.

## Sumber

`stories/<slug>/sources.md`:

```
| # | Klaim | Sumber | Tanggal akses | Catatan |
|---|---|---|---|---|
| 1 | ... | URL | 2026-12-02 | ... |
```

- Minimal **12 klaim**, semua angka yang diucapkan harus ada di tabel.
- Kalau dua sumber berbeda (mis. 38 m³ vs 50 m³), tulis **catatan konflik** dan pilih satu,
  sebutkan pilihan itu di `SCRIPT.md` bagian catatan produksi.
- Jangan menambah detail warna/kulit/ cuaca yang tidak ada di sumber — itu tugas desain, bukan narasi.

## Struktur file

```
stories/<slug>/
  sources.md      # klaim + konflik
  SCRIPT.md       # front-matter + tabel 19 baris + catatan produksi
  voice/voice.wav # hasil akhir
  voice/words.json
```

`SCRIPT.md` wajib diawali front-matter: `title`, `slug`, `format`, `language`, `target`, `voice`, `look`, `world`.
