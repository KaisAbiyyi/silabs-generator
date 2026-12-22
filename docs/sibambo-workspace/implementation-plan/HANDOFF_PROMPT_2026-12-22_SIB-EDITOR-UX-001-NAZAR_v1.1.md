# HANDOFF PROMPT — Nazar · SIB-EDITOR-UX-001 dan SILABS · UI yang bagus

| Field | Nilai |
|---|---|
| Versi | 1.1, menggantikan [v1.0](HANDOFF_PROMPT_2026-12-21_SIB-EDITOR-UX-001-NAZAR_v1.0.md). Yang berubah hanya nama orang dan nomor WP; tugas dan bobotmu sama |
| Tanggal | 2026-12-21, Asia/Jakarta |
| Penulis | Claude Opus 5.5 (`claude-opus-5-5`) |
| Status | Prompt arah. **Bukan** PLAN beku; PLAN per WP ditulis penerima dan disetujui Kais. |
| Pasangan | [Jarwo](HANDOFF_PROMPT_2026-12-22_SIB-EDITOR-REMAKE-001-JARWO-TEST_v1.0.md) · [Alvin](HANDOFF_PROMPT_2026-12-22_SIB-MCP-DEPTH-001-ALVIN_v1.2.md) · [Nazar](HANDOFF_PROMPT_2026-12-22_SIB-EDITOR-UX-001-NAZAR_v1.1.md) |

Salin semua teks di bawah garis ini ke sesi agent-mu.

---

Tugasmu satu: **buat UI Sibambo yang bagus.** Pekerjaan teknis dipegang Kais dan Alvin, dan Jarwo menguji, jadi bebanmu sengaja sekitar setengah dari mereka. Pakai waktunya untuk memikirkan desain, bukan mengejar jumlah fitur.

## Dua desain, berurutan

### 1 · SILABS (WP-11)

Aplikasi tempat pemilik rumah menceritakan rumah impiannya. Fungsinya jalan, tapi Kais menolak tampilannya.

Buka `<DOCS>/research/SILABS_UI_BRIEF_UNTUK_NAZAR_2026-12-21.html` di browser. Isinya tangkapan layar, masalah, batasan, dan lembar kerja. Serahkan:
- jawaban lembar kerja;
- dua arah desain yang benar-benar berbeda, masing-masing empat layar (Beranda, satu pertanyaan, Ruang, Ringkasan) di lebar 1280 dan 390 piksel;
- rekomendasimu dalam satu paragraf.

### 2 · Editor (WP-30 langkah 2, dulu WP-20)

Mulai setelah arah SILABS dipilih. Keadaan Editor sekarang:
- Toolbar punya 9 ikon tanpa nama. Move, Rotate, Scale, Offset, Paint, dan Circle tersembunyi di panel **Modeling** yang tertutup.
- Panel itu melayang di atas kanvas dan berisi puluhan kolom angka.
- Status bar memakai istilah teknis, dan bahasanya campur Inggris dan Indonesia.
- Yang sudah baik: kanvas lega, token warna terang dan gelap, pintasan keyboard.

Rancang satu layar kerja yang menjawab empat hal:
1. **Alat mudah ditemukan.** Berkelompok, punya nama, dan bisa dicari.
2. **Panel kanan yang tenang.** Memilih dinding menampilkan data dinding, bukan data face.
3. **Selalu tahu langkah berikutnya**, dalam bahasa biasa. Angka bisa diketik saat menggambar.
4. **Agent terasa sebagai rekan kerja.** Terlihat apa yang sedang ia ubah, dan mudah dibatalkan.

Kebiasaan SketchUp untuk pintasan dan urutan kerja boleh diikuti supaya arsitek langsung bisa. Jangan menyalin ikon atau tampilannya. Serahkan mockup untuk empat keadaan: dokumen kosong, sedang menggambar, dinding terpilih, dan agent sedang bekerja.

## Cara desainmu dinilai

1. Kamu menyerahkan mockup dan alasannya.
2. Claude menilai saat Kais menugaskannya, memakai kriteria di bawah.
3. **Kais yang memutuskan.** Setelah itu baru koding, satu desain per satu waktu.

| Kriteria | Pertanyaannya |
|---|---|
| Jelas | Orang baru tahu harus menekan apa tanpa dijelaskan? |
| Berkarakter | Terasa merancang rumah, bukan mengisi formulir atau memakai template? |
| Rapi | Hierarki, jarak, dan warna konsisten di semua layar? |
| Fokus | Yang penting menonjol, yang jarang dipakai tidak mengganggu? |
| Terpakai semua orang | Kontras AA, fokus keyboard terlihat, tetap enak di layar kecil? |
| Bisa dibangun | Cocok dengan data dan fungsi yang ada? |

## Kapan boleh koding

| Desain | Setelah |
|---|---|
| SILABS | WP-07 dan WP-10 dari Alvin merged, dan arahmu dipilih |
| Editor | WP-30 langkah 1 dari Alvin merged, dan arahmu dipilih |

PR-nya berisi tangkapan layar sebelum dan sesudah, dan tes otomatis yang ada tetap hijau. Kalau tampilan yang kamu mau membutuhkan perubahan perilaku simpan, Undo, koneksi agent, atau skema brief, tulis kebutuhannya dan minta Alvin.

## Tujuan bersama

Owner (Kais) mau MCP Sibambo sedetail mungkin. Kalau hasil desain agent kurang bagus, sebabnya harus kemampuan model AI-nya, **bukan** karena sistem kita tidak punya alat, menolak detail, atau menyembunyikan informasi. Bersamaan dengan itu, sibambo-editor terus bertambah fitur sampai bisa menggantikan SketchUp.

Tiga aturan yang mengikat ketiga orang:

1. **Setara.** Apa pun yang bisa dilakukan orang di Editor harus bisa dilakukan agent lewat MCP, dan sebaliknya. Fitur baru belum selesai kalau baru ada di satu sisi.
2. **Batas harus terlihat.** Kalau sistem menolak, jawabannya menyebut nama batas, nilai sekarang, nilai maksimum, dan jalan keluarnya. Tidak ada detail yang dibuang diam-diam.
3. **Batas dinaikkan dengan ukuran, bukan tebakan.** Ukur waktu, memori, dan ukuran file dulu.

## Persiapan mesin

- `<WORKSPACE>` = folder berisi `silabs-generator`, `sibambo-bomc-builder`, dan `sibambo-editor` berdampingan. Clone dari `https://github.com/KaisAbiyyi/<nama-repo>.git` bila belum ada, lalu `git fetch origin`.
- `<DOCS>` = `<WORKSPACE>/silabs-generator/docs/sibambo-workspace` pada `main`. Baca `AGENTS.md` di situ sebelum mulai; aturannya mengikat.
- Path `D:\projects\sibambo\...` di dokumen berarti `<WORKSPACE>\...` di mesinmu. Bila workspace tidak di D:, set `SIBAMBO_ALLOW_ANY_DRIVE=1`.
- Kerja di git worktree baru di bawah `<WORKSPACE>/scratch/worktrees/`. Arahkan `TEMP` dan `TMP` ke `<WORKSPACE>/scratch/`.
- Cabang dasar Editor dan Builder: `work/se-05/full-sync-20261113`. Cabang dasar silabs-generator: `main`. Selalu pakai ujung terbaru.

## Aturan kerja

- Desain baru butuh **PLAN** dulu: file `MASTER_IMPLEMENTATION_PLAN_<tanggal>_<ID>_v<versi>.md` dengan struktur wajib di `AGENTS.md`. Model penulis PLAN harus memenuhi syarat di sana. Kode dimulai setelah Kais menyetujui PLAN itu.
- Satu PR per WP, kecil dan bisa diuji. Jangan merge PR sendiri; reviewer yang merge.
- **Jangan menjalankan Claude Code, Codex, atau LLM lain terhadap MCP sebagai bukti.** Kamu hanya menjalankan tes otomatis. Kais yang menguji perilaku agent.
- Tes yang gagal tetap dilaporkan gagal. Jangan melonggarkan ambang, timeout, atau golden supaya hijau.
- Kalau repo ternyata berbeda dari isi prompt ini, percaya repo dan laporkan bedanya.
- Tutup tiap WP dengan `IMPLEMENTATION_SUMMARY` yang diakhiri **User Test Card**: apa yang berubah, cara menyalakan, apa yang dilihat, cara melapor.

## Siapa memegang file apa

| Orang | File yang boleh diubah |
|---|---|
| **Kais** | `packages/core-*` (kontrak dan topologi), `packages/bomc-document`, Editor `src/lib/arch/**` kecuali yang dipegang Alvin; panduan Builder `walls`, `openings`, `slabs`, `spaces`, `recipes`, dan elemen baru |
| **Alvin** | Editor `src/lib/authoring/**/*.ts`, `src/lib/agent/*.ts`, `src/lib/arch/{tools,model-ops}.ts`, `packages/viewport`, `src/routes/+page.svelte` **selama WP-30 langkah 1**; operasi baru di `packages/core-*` pada file sendiri, sedangkan perubahan kontrak inti lewat Kais; Builder `service/**/*.py`; panduan `freeform`, `perception`, `editing`, `errors`; `silabs-generator` selain tampilan |
| **Jarwo** | File tes, fixture, korpus, skrip ukur, dan workflow CI di ketiga repo. **Bukan** kode produksi: bug dilaporkan ke pemilik file |
| **Nazar** | Tampilan: Editor `*.svelte` dan `src/lib/ui/**` setelah WP-30 langkah 1 merged; `silabs-generator` `*.svelte` dan CSS setelah WP-10 merged. Sebelum itu desain, bukan kode |

Butuh perubahan di file orang lain? Tulis kontraknya (nama fungsi, input, output) di PR-mu dan minta pemiliknya. Jangan edit sendiri. `index.md` panduan boleh ditambah satu baris oleh siapa pun yang menambah topik.

## Laporan pertama yang ditunggu

Lembar kerja SILABS yang terisi dan dua arah desainnya. Belum perlu kode.
