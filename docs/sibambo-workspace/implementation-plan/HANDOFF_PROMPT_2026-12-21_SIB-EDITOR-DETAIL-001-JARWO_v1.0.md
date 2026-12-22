# HANDOFF PROMPT — Jarwo · SIB-EDITOR-DETAIL-001 · bangunan yang detail

| Field | Nilai |
|---|---|
| Versi | 1.0 |
| Tanggal | 2026-12-21, Asia/Jakarta |
| Penulis | Claude Opus 5.5 (`claude-opus-5-5`) |
| Status | Prompt arah. **Bukan** PLAN beku; PLAN per WP ditulis penerima dan disetujui Kais. |
| Pasangan | [Jarwo](HANDOFF_PROMPT_2026-12-21_SIB-EDITOR-DETAIL-001-JARWO_v1.0.md) · [Alvin](HANDOFF_PROMPT_2026-12-21_SIB-MCP-DEPTH-001-ALVIN_v1.0.md) · [Nazar](HANDOFF_PROMPT_2026-12-21_SIB-EDITOR-UX-001-NAZAR_v1.0.md) |

Salin semua teks di bawah garis ini ke sesi agent-mu.

---

Kamu mengerjakan **isi bangunan** di Sibambo Editor: elemen arsitektur, material, dan komponennya, sampai sedetail yang dibutuhkan arsitek. Kamu melanjutkan kerja Jarwo di WP-01 dan WP-02.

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
| **Jarwo** | Editor `apps/editor/src/lib/arch/**` kecuali yang dipegang Alvin; panduan Builder `walls`, `openings`, `slabs`, `spaces`, `recipes`, dan topik elemen baru; `src/routes/+page.svelte` **selama WP-19 saja** |
| **Alvin** | Editor `src/lib/authoring/**/*.ts`, `src/lib/agent/*.ts`, `src/lib/arch/{tools,model-ops}.ts`, `packages/viewport`; Builder `service/**/*.py`; panduan `freeform`, `perception`, `editing`, `errors`; `silabs-generator` **selama WP-07 dan WP-10 saja** |
| **Nazar** | Tampilan: Editor `*.svelte` dan `src/lib/ui/**` setelah WP-19 merged; `silabs-generator` `*.svelte` dan CSS setelah WP-10 merged. Sebelum itu Nazar mengerjakan desain, bukan kode |

Butuh perubahan di file orang lain? Tulis kontraknya (nama fungsi, input, output) di PR-mu dan minta pemiliknya. Jangan edit sendiri. `index.md` panduan boleh ditambah satu baris oleh siapa pun yang menambah topik.

## Keadaan sekarang (dicek 21 Desember, Editor `75aabff`)

- Hanya ada 4 jenis elemen: `wall`, `slab`, `opening`, `space`. Atap dibuat sebagai slab datar. Tidak ada tangga, plafon, kolom, balok, pagar, atau kanopi.
- Material hanya warna RGBA dan opacity, disimpan per modul.
- Pintu dan jendela adalah kotak sederhana; kusen, kaca, dan daun tidak punya spesifikasi.
- Batas per modul: 128 elemen, 64 KiB parameter, 4096 face, 20.000 segitiga. Batas per dokumen: 64 modul dan 512 KiB metadata `arch`.
- Pengukuran EV3: satu pintu profesional memakai 64 face dan 180 segitiga, jadi maksimal sekitar 63 pintu detail per modul. **Face** yang habis duluan.
- Pengukuran EV2: Rooms dan Benchmark tetap membuka file berbentuk v3; Editor yang sekarang menolaknya menjadi read-only.
- PR 46 (WP-01, pilih dinding luar) sudah digabung dengan SE-05 dan regresi box-select-nya diperbaiki. PR itu menunggu review Alvin dan tes ulang Kais. PR 41 (reconnect) menunggu tes ulang Kais.

## Tugas, berurutan

**0 · Review.** Review [Builder 104](https://github.com/KaisAbiyyi/sibambo-bomc-builder/pull/104), lalu [Editor 45](https://github.com/KaisAbiyyi/sibambo-editor/pull/45) dan [Editor 47](https://github.com/KaisAbiyyi/sibambo-editor/pull/47). Setelah 104 merged, ganti kedua SHA cp10 di Editor 45 ke merge commit-nya sebelum merge 45. Bila modelmu tidak memenuhi syarat reviewer di `AGENTS.md`, minta Kais menunjuk orang lain.

**WP-19 · Rapikan fondasi UI Editor.** Mulai setelah PR 46 dan 41 merged. Tampilan tidak boleh berubah. Nazar dan Alvin menunggu ini.
- Pecah `src/routes/+page.svelte` (1.822 baris) menjadi komponen: menu, toolbar, panel kanan, status, dialog, dan viewport.
- Buat satu command registry: id, nama, ikon, pintasan, syarat aktif, dan aksi. Menu dan toolbar membaca dari sana.
- Selesai kalau semua tes browser lulus tanpa mengubah harapannya, dan menambah satu tool dummy hanya menyentuh registry dan file tool itu. Setelah merged, file tampilan jadi milik Nazar.

**WP-04 · PLAN arch v3 (SIB-EDITOR-DETAIL-001 v1.1).** Tulis sejajar dengan WP-19. Bekukan keputusan ini:
- Tiga lapis: katalog material → tipe rakitan → elemen. Disimpan sekali per dokumen, elemen hanya merujuk `typeId`.
- Tempat penyimpanan, batas ukuran baru, dan migrasi v2 → v3 saat disimpan. Dokumen v2 harus tetap terbuka.
- Cara keluar dari batas face: memecah modul otomatis, komponen berulang sebagai instance, atau batas lebih tinggi. Pilih dengan data.
- Kontrak untuk Alvin (cara agent membaca dan mengubah tipe) dan Nazar (data yang tampil di panel properti).
- Nomor WP di bawah ini usulan; urutannya boleh kamu ubah dengan alasan.

**WP-13 · Material, rakitan, dan bukaan detail.** Dinding berlapis (bata, plester, aci, cat per sisi). Jendela dan pintu dengan kusen berprofil, daun berpanel, kaca bertebal nyata, engsel, handle, dan jenis buka (casement, sliding, jungkit, mati, lipat). Agent bisa mengganti kaca satu jendela atau profil semua kusen lantai 1 dengan satu perintah.

**WP-14 · Atap, tangga, plafon, dan elemen luar.** Atap pelana, perisai, dan miring dengan overstek, lisplang, dan talang; skylight dan clerestory; tangga dengan bordes dan railing; plafon dengan drop ceiling; kanopi, pagar tembus pandang, gerbang, dan planter. Elemen luar ini penting karena `design-process` meminta agent merespons tapak dengan buffer, peneduh, dan tanaman.

**WP-15 · Struktur.** Kolom, balok, sloof, ring balk, pondasi. Atributnya usulan, bukan hitungan struktur. Setiap angka membawa `source` dan `confidence`. **Jangan mengarang angka SNI.**

## Selesai kalau (per elemen baru)

1. Agent bisa membuat, membaca, mengubah, dan menghapusnya dengan `edit_model` dan `describe_element` memakai id yang stabil.
2. Elemen menyambung benar dengan tetangganya, tanpa celah atau muka ganda. Edge-nya tampil seperti di SketchUp.
3. Denah dibuat dari geometri yang sama dan simbolnya benar. Pintu tetap tertutup di 3D.
4. Simpan lalu buka lagi menghasilkan data identik; hash golden sama di Bun, Node, dan Chromium.
5. `check_model` menemukan kesalahan yang masuk akal, misalnya plafon di atas tinggi dinding.
6. Panduan Builder punya contoh yang benar-benar dijalankan oleh tes.

## Berhenti dan lapor kalau

Dokumen v2 lama tidak bisa dibuka, golden G1 atau G4 berubah tanpa sengaja, atau Rooms/Benchmark gagal membuka file baru.

## Laporan pertama yang ditunggu

Verdict tiga PR review, PR WP-19, lalu link PLAN v1.1 dengan daftar keputusan yang perlu disetujui Kais.
