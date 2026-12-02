# Audio — VO, musik, mix

## 1. VO (Gemini TTS)

Model `gemini-3.8-flash-tts`, suara **Fola**, 48 kHz mono, Bahasa Indonesia.

```powershell
# teks = kolom Narasi dari SCRIPT.md, satu baris per baris (tanpa nomor)
python scripts/gemini_tts.py --text-file vo.txt --out voice/raw.wav --no-style
python scripts/words_from_voice.py voice/raw.wav voice/words_raw.json --language id
```

**Penting:** `--no-style` — teks style dibacakan sebagai narasi (sudah terukur). Jangan kirim
prompt gaya lewat API; atur nada lewat tulisan naskah.

Fola bicara ±**2,2 kata/detik** dan memberi jeda panjang di tiap titik. Jangan dilawan di prompt;
rapatkan setelah jadi:

```powershell
python scripts/vo_tighten.py voice --gap 0.05 --stop 0.10 --tail 0.35
python scripts/trim_voice.py voice/raw_tight.wav voice/words_tight.json voice/final --line 0.22 --word 0.12 --tempo 1.25
# tulis hasilnya kembali sebagai voice/voice.wav + voice/words.json
```

Hasil acuan: 219 kata, 99,1 s → 82,2 s → **65,8 s** (3,3 kata/detik, pitch utuh).

`words.json` = `[{ "w": "Tahun", "beat": 1, "s": 0.0, "e": 0.24 }, ...]`.
`beats.json` = `[{ "n": 1, "f0": 0, "f1": 132 }, ...]` (frame @30 fps).

## 2. Musik

Skor **orisinal**, disintesis (numpy/scipy), bukan stok. Kunci **D minor**, tempo ±102, nada
"dokumenter nakal": serius tapi konyol.

| Bagian | Beat | Isi |
|---|---|---|
| A hook | 1–2 | drone rendah + pizzicato jarang + tik jam |
| B runtuh | 3 | timpani + cymbal + tuba jatuh + gemuruh; lalu **hening** |
| C panik | 4–5 | pizz 16th cepat, tuba marah 2–3 nada, snare buzz |
| D model/komite | 6–7 | pad minor tahan + tik; pluck komite berulang; glock di angka kecil |
| E gagal | 8–10 | "wah-wah" horn turun per percobaan; bass berat saat timbal |
| F latihan | 11–13 | pizz staccato mengendap; bor; ritardando tik jam |
| G trik | 14–15 | glock arpeggio (ide), lalu groove bass + brush + vibes |
| H hasil | 16–18 | pad mayor hangat + vibes; **drop** di kalimat "masih miring" |
| I deadpan | 19 | satu pluck rendah + sus chord, biarkan menggantung |

Aturan:

- Musik **berhenti** tepat sebelum kalimat penutup; hening itu bagian dari lelucon.
- Nada terakhir selesai di frame terakhir, jangan dipotong.
- SFX gambar: bor, runtuhan, gerbang, gumam, desis, clink, slurp, whoosh kartu.
- Jangan menaruh SFX di setiap potongan — hanya di aksi yang terlihat.

## 3. Mix

| Stem | LUFS |
|---|---|
| voice | −16 |
| musik (sebelum duck) | −21 |
| SFX | −26 |
| **master** | **−15 ± 0,5**, true peak ≤ −1,0 dBTP |

Ducking −5,5 dB saat bicara, attack 50 ms, release 400 ms. Master limiter look-ahead, ceiling −1,4 dB
supaya TP ≈ −1,2.

Cek wajib:

```powershell
ffmpeg -nostats -i out/audio/mix.wav -filter_complex ebur128=peak=true -f null -
```

`scripts/audio/score_pisa.py` adalah implementasi acuan (baca sebagai contoh, bukan template mati).
