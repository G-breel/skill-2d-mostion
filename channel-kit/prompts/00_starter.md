# 00 — Pesan pembuka (tempel ini ke AI lain)

Ganti `<JUDUL>` dan `<FOLDER>`.

---

Kamu membuat **satu** short 3D kartun vertikal (9:16) untuk channel ini.

**Baca dulu, berurutan, sebelum menulis apa pun:**
1. `channel-kit/AGENTS.md`
2. `channel-kit/tokens.json`
3. `channel-kit/spec/story.md`
4. `channel-kit/spec/style.md`
5. `channel-kit/spec/audio.md`
6. `channel-kit/spec/render.md`
7. `channel-kit/spec/qa.md`
8. `channel-kit/examples/pisa-1990.md`

**Judul baru:** `<JUDUL>`
**Folder kerja:** `C:\shorts\<FOLDER>` (salin dari `C:\shorts\pisa` sesuai README).

**Aturan kerja:**
- **Jangan membuat project Remotion baru dari nol.** Salin `C:\shorts\pisa` sesuai README, lalu ganti
  cerita/set/shot. Project dari nol = render hitam (Canvas salah, tanpa background/lampu, tanpa env script).
- Mulai dari **gate 1**: riset + `sources.md` + `SCRIPT.md` (tabel 19 baris). Berhenti di situ.
- Jangan menulis kode 3D, jangan render, jangan panggil TTS sebelum saya setujui gate 1.
- Setiap angka di narasi harus punya sumber bernomor. Kalau sumber bertentangan, tulis catatannya.
- Bahasa narasi: Indonesia, deadpan, tanpa jargon, angka ditulis penuh.
- Kalau kamu ragu soal jarak kamera, jalankan `python channel-kit/tools/frame_math.py` — jangan menebak.

Setelah gate 1 saya setujui, lanjut gate 2 (storyboard) dengan format yang sama seperti
`examples/pisa-1990.md`, lalu gate 3 (19 still), lalu gate 4 (draft dengan VO + musik).

---

## Variasi

- **Minta riset saja dulu:** tambahkan "Untuk sekarang hanya riset + sumber, belum menulis naskah."
- **Lanjut dari project yang sudah ada:** ganti kalimat folder dengan "Lanjutkan project di `<path>`,
  baca `stories/<slug>/SCRIPT.md` dan `out/THUMBS.md` yang sudah ada."
- **Revisi naskah:** "Revisi baris 3, 7, 12. Pertahankan 19 baris dan 190–240 kata. Tunjukkan
  tabel sebelum/sesudah."
