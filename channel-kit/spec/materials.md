# Material — tekstur, bukan warna polos

Kesalahan paling mahal di channel ini: permukaan besar diberi **satu warna rata**. Hasilnya
terbaca plastik, bukan kertas. Setiap benda harus punya tiga lapis:

| Lapis | Skala | Yang terlihat | Sumber |
|---|---|---|---|
| mottling | 0,3–2 m | awan warna, bagian pudar/bersih | 60–80 radial gradient lembut |
| grain | 1–10 mm | serat/butir kertas, pasir batu | noise + garis serat 4–18 px |
| edge wear | 2–10 cm | sudut lebih gelap/terang | gradient di tepi UV atau vertex color |

Ketiganya **prosedural canvas**, bukan file gambar: deterministik, tanpa aset, aman untuk render ulang.
Implementasi siap pakai: `snippets/materials.ts` (salin ke `src/videos/<slug>/`).

## Aturan keras

1. Permukaan **> 0,5 m²** tidak boleh satu warna. Minimal mottling + grain.
2. **1 tile = 1 m** di dunia. Jangan bergantung pada UV mesh; set `repeat` dari ukuran objek.
3. `map` = `SRGBColorSpace`; `bumpMap`/`roughnessMap` = linear (jangan di-set sRGB).
4. `anisotropy = 4`, `wrapS/T = RepeatWrapping`. Tanpa ini, lantai jadi blur saat kamera rendah.
5. Maks **12 tekstur unik per film**, 512² (langit 1024²). Reuse antar shot; jangan bikin per mesh.
6. Grain harus **statis** (tekstur), bukan noise per frame — noise per frame bikin shimmer saat kamera bergerak.
7. Jangan pakai `bumpScale` > 0,02 pada objek kecil; grain halus lebih baik daripada relief palsu.

## Resep per bahan

| Bahan | Base | Mottling | Grain | Roughness | Catatan |
|---|---|---|---|---|---|
| batu terang | `#f2e9d6` | 0,05 | halus, 512 | 0,92 | tambah 3–5 retak tipis `#b9a88c` |
| batu sedang | `#e0d2b8` | 0,06 | halus | 0,9 | blok besar beda repeat 0,8 |
| plester | `#efe6d4` | 0,04 | sangat halus | 0,95 | bercak lembap di dekat tanah |
| kayu | `#6b4a2e` | 0,03 | garis serat vertikal 1–3 px | 0,75 | 3 nada: `#5a3d26`, `#7a5636`, `#8a6440` |
| logam/timbal | `#8d8f96` | 0,02 | bintik oksidasi | 0,45 | metalness 0,35; jangan cermin |
| kain/terpal | `#c9b79a` | 0,04 | anyaman 2 px | 0,98 | garis lipatan lebih gelap |
| kertas (kartu) | warna art | 0 | serat 512 | 0,9 | lihat bagian bawah |
| kaca | — | — | — | 0,1 | `transparent`, tanpa grain; satu highlight saja |

Warna dasar tetap dari palet `spec/style.md`. Tekstur tidak boleh menggeser hue — hanya
mengubah terang dan kekasaran.

## Karakter & kartu 2D (tetap 2D, jangan dimodel)

Karakter tetap potongan kertas datar. Yang membuatnya "kertas", bukan stiker:

1. **Border putih** 14 px di 512 px (≈ 4 % lebar) — dilate 3 ring, bukan stroke.
2. **Edge kardus** `#b9ad9c` 2,5 px, offset 1,5 px ke bawah.
3. **Grain** di atas art, `source-atop`, alpha 0,85.
4. `alphaTest = 0.5`, `alphaToCoverage = true`.
5. **Shadow ikut bentuk potongan**: `customDepthMaterial` dengan `alphaMap` + `RGBADepthPacking`.
   Tanpa ini, bayangan karakter jadi persegi panjang.

`finishCut()` di `snippets/materials.ts` melakukan 1–3 sekaligus.

## Opsional dari library (jangan default)

- **Halftone di bayangan** (Memphis): titik terang di area shadow, ukuran 0,38 m di dunia.
  Cocok untuk kesan cetak; jangan digabung dengan lens blur berat.
- **Outline pass** dari normal+depth, 1,7 px, warna tinta. Kalau dipakai, matikan bloom.
- **Face tone** (3 nada: atas terang, samping base, belakang −0,5): hanya untuk benda yang
  memang mau terbaca "kayu mainan"; jangan dicampur DOF.

Ambil satu, jangan tiga. Gaya kita tetap paper diorama dengan lensa, bukan print datar.

## Jangan

- Warna flat di lantai, dinding menara, atau langit.
- Grain 4096² untuk objek 20 px di layar.
- Noise GPU per frame (shimmer).
- Tekstur foto/scan asli — selalu prosedural, biar konsisten antar film.
- Menambah tekstur untuk menutupi shot yang salah kamera. Perbaiki shot-nya dulu.

## Cek sebelum gate 3

1. Tiga permukaan terbesar di tiap shot punya tekstur yang terlihat di 100 % zoom.
2. Di 25 % zoom tekstur tidak jadi bintik berisik.
3. Kamera bergerak pelan: tidak ada shimmer/aliasing di lantai.
4. Karakter: border putih + grain terlihat, shadow mengikuti bentuk potongan.
5. Tidak ada dua material berbeda yang memakai tekstur identik dengan repeat sama (terbaca copypaste).
