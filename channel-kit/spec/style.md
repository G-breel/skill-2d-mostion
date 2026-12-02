# Gaya visual — paper diorama

Dunia dibuat seperti **maket kertas di atas meja**: tanah berlapis, bangunan bertekstur karton,
karakter potongan kertas, satu matahari, langit cat. Bukan realistis, bukan low-poly bersih.

## Palet (sRGB — pakai `new THREE.Color().setStyle(hex)`)

| Peran | Hex |
|---|---|
| batu terang | `#f2e9d6` |
| batu sedang | `#e0d2b8` |
| batu bayang | `#b9a88c` |
| recess arcade | `#5a5147` |
| rumput | `#8d9a68` |
| tanah lapis 1/2/3 | `#6b5442` `#8a6d54` `#a98a6b` |
| langit atas / horizon | `#7fb0dd` `#e8ddc8` |
| timbal | `#8d8f96` |
| kayu | `#6b4a2e` |
| tinta | `#2b2622` |
| aksen merah / biru | `#b8342c` `#2f5f8f` |

Aksen dipakai **hemat**: satu objek merah per shot, sisanya netral.

## Proporsi yang dikunci

| Objek | Ukuran model |
|---|---|
| karakter | 2,16 m tinggi (kartu) |
| menara | 10,4 m tinggi, diameter dasar 4,2 m |
| gerbang | 5,5 m |
| kartu kertas | 2,5 m |
| penggaris | 2,6 m |
| tangki/dewar | 2,6 m panjang |

Menara: 8 tingkat + belfry. **14–16 kolom per tingkat**, recess `#5a5147`, dan **dinding dalam**
(silinder r × 0,86) supaya terlihat kedalaman, bukan lubang cokelat. Ini kesalahan terbesar di
versi pertama: kolom terlalu jarang + recess terlalu gelap → terbaca seperti gedung parkir.

## Kamera (portrait 9:16)

Rumus: `d = (ukuran / fill) / (2 · tan(vfov/2))` untuk tinggi;
untuk lebar: `H = W · 16/9` lebih dulu. Pakai `tools/frame_math.py`, jangan menebak.

| Shot | Ukuran subjek | fill | vfov | jarak |
|---|---|---|---|---|
| karakter MS | 2,16 m | 0,55 | 32 | **6,8 m** |
| karakter dekat | 2,16 m | 0,65 | 34 | **5,5 m** |
| prop (rig/penggaris) | 2,6 m | 0,55 | 42 | **6,2 m** |
| kaki menara + prop | 4,2 m lebar | 0,80 | 42 | **12,1 m** |
| gerbang + turis | 5,5 m | 0,72 | 42 | **10,0 m** |
| kartu di easel | 2,5 m lebar | 0,82 | 40 | **7,4 m** |
| menara utuh | 10,4 m | 0,70 | 44 | **18,4 m** |
| menara utuh longgar | 10,4 m | 0,55 | 44 | **23,4 m** |

Aturan tambahan:

- Jangan pernah lebih dekat dari **4,5 m** ke subjek yang lebih tinggi dari 2 m.
- Shot yang menampilkan kaki menara **wajib vfov ≥ 40**. vfov 26 di portrait hanya punya
  horizontal ~15° — semua masuk ke dalam menara.
- Horizon di sepertiga bawah; sisakan ruang kosong di atas untuk retensi.
- Satu gerak kamera per shot (drift/dolly kecil), tanpa goyang.

## Karakter

- Paper cutout: badan karton dengan tepi putih tipis, wajah besar, ekspresi jelas, kaki garis.
- 6–8 ekspresi per karakter; ganti ekspresi per beat, bukan per frame.
- Warna pakaian membedakan peran (insinyur putih, pejabat gelap + selempang, turis 5 warna).
- Bayangan jatuh dari badan kartu (castShadow) supaya tidak terlihat temple.

## Cahaya

Empat preset, satu aktif per shot:

| Preset | Matahari | Langit | Dipakai untuk |
|---|---|---|---|
| `noon` | tinggi, putih hangat | biru | setup, hook |
| `grey` | rendah, lembut | abu | kegagalan, komite |
| `dust` | hangat, haze | kekuningan | runtuh, panik |
| `golden` | rendah, oranye | jingga | hasil, penutup |

Satu directional light + ambient/IBL. Bayangan lembut, tidak hitam pekat.

## Prop

- Semua prop **ada di dunia**, bukan ditempel ke kamera. Kartu kertas berdiri di easel kayu.
- Prop yang sama dipakai ulang di beberapa shot; pindahkan posisinya per shot di `shots.ts`.
- Beri satu detail kecil yang bisa dibaca di 200 px: spoil pile di bor, collar beton, paku di penggaris.

## Material

Tidak ada permukaan polos. Setiap benda besar = warna dasar + mottling + grain (prosedural canvas,
1 tile = 1 m). Karakter tetap potongan kertas: border putih 4 %, edge kardus, grain, dan shadow
yang ikut bentuk potongan. Resep per bahan + kode: `spec/materials.md` dan `snippets/materials.ts`.

## Post

`lens → N8AO → bloom(0.32) → tone neutral → sat +0.32 → contrast +0.06 / brightness −0.03 → vignette(0.3, 0.5)`, multisampling 4.
Tiap efek punya toggle `post.*` dan **wajib** mencetak `[FX] <nama> active` supaya gate bisa membuktikan.

## Jangan

- Jangan memakai HDRI/aset eksternal yang tidak ada di repo — buat langit + IBL sendiri (`kit.ts`).
- Jangan menaruh caption/label di dalam gambar.
- Jangan memakai warna jenuh di seluruh frame; nilai (value) dulu, warna kemudian.
- Jangan mengandalkan DOF untuk menyembunyikan prop yang salah tempat.
