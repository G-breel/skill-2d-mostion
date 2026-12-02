# 04 — Perbaiki shot yang gagal (gate 3)

Tempel bersama still yang jelek.

---

Ini still yang gagal: `<path>`. Shot <n>, beat <n>.

Diagnosis dulu, jangan langsung ubah kamera. Periksa berurutan:

1. **Subjek utuh?** Kalau terpotong: hitung ulang jarak.
   `python channel-kit/tools/frame_math.py --subject <tinggi/lebar m> --fov <vfov> --fill <0.55..0.85>`
   Tulis jarak lama vs jarak baru.
2. **vfov:** shot yang menampilkan kaki menara/wide wajib 40–46. Di bawah 40, horizontal view
   terlalu sempit dan kamera masuk ke bangunan.
3. **Yang mengisi frame:** kalau dinding/lantai mengisi > 50 %, subjeknya salah tempat —
   pindahkan subjek, bukan zoom.
4. **Prop:** ada bayangan? kaki menyentuh tanah? kalau tidak, perbaiki posisi Y, bukan skala.
5. **Keterbacaan 200 px:** siluet subjek dikenali? kalau tidak, ubah sudut atau jarak, jangan
   menambah kontras.
6. **Cahaya:** apakah preset sesuai beat? (noon untuk setup, grey untuk gagal, golden untuk hasil.)

Lalu:

- Ubah **satu variabel** per iterasi (jarak ATAU sudut ATAU posisi prop).
- Render ulang shot itu saja (`--beat <n>`), jangan 19 shot.
- Tunjukkan sesudah: jarak, vfov, fill %, dan still baru.
- Jangan menambah caption/label untuk menutupi shot yang gagal.
