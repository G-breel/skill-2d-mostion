# 02 — Storyboard (gate 2)

Tempel setelah naskah disetujui.

---

Buat `out/THUMBS.md`: **19 shot**, satu per baris narasi. Jangan menulis kode.

Format tiap shot:

```
### Shot <n> — beat <n> (<kata kunci>)
- Penonton harus lihat: <satu hal, bisa diperiksa di still>
- Subjek & ukuran: <mis. karakter 2,16 m / kaki menara 4,2 m / kartu 2,5 m>
- Sudut & kamera: <mis. low 3/4 dari kanan, vfov 42>
- Aksi: <apa yang berubah selama shot>
- Cahaya: noon | grey | dust | golden
- Catatan: <prop yang harus ada, hal yang mudah salah>
```

Aturan:

- Kolom "penonton harus lihat" harus **spesifik dan terlihat**: "enam kartu ahli berjajar",
  bukan "suasana rapat".
- Hitung jarak kamera dengan `python channel-kit/tools/frame_math.py --subject <m> --fov <deg> --fill <0..1>`.
  Tulis jaraknya di catatan.
- Shot yang menampilkan kaki menara/wide: **vfov 40–46**.
- Karakter: 55–75 % tinggi frame.
- Kartu kertas: berdiri di easel di dunia, 80–85 % lebar frame.
- Satu gerak kamera per shot.
- Tidak ada caption/label/title card.

Sebelum berhenti:

- Tandai 3 shot yang paling berisiko gagal dan jelaskan risikonya.
- **Berhenti. Minta persetujuan.**
