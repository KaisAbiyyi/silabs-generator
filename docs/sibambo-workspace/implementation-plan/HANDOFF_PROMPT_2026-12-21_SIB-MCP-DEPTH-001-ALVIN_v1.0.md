# HANDOFF PROMPT — Alvin · SIB-MCP-DEPTH-001 · MCP tanpa batas sistem

| Field | Nilai |
|---|---|
| Versi | 1.0 |
| Tanggal | 2026-12-21, Asia/Jakarta |
| Penulis | Claude Opus 5.5 (`claude-opus-5-5`) |
| Status | Prompt arah. **Bukan** PLAN beku; PLAN per WP ditulis penerima dan disetujui Kais. |
| Pasangan | [Jarwo](HANDOFF_PROMPT_2026-12-21_SIB-EDITOR-DETAIL-001-JARWO_v1.0.md) · [Alvin](HANDOFF_PROMPT_2026-12-21_SIB-MCP-DEPTH-001-ALVIN_v1.0.md) · [Nazar](HANDOFF_PROMPT_2026-12-21_SIB-EDITOR-UX-001-NAZAR_v1.0.md) |

Salin semua teks di bawah garis ini ke sesi agent-mu.

---

Kamu mengerjakan **kemampuan agent** di Sibambo: tool MCP, penglihatan agent, dan operasi modeling ala SketchUp yang dipakai bersama oleh agent dan orang. Kamu melanjutkan kerja Alvin di WP-09 dan WP-10.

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

## Keadaan sekarang (dicek 21 Desember, Editor `75aabff`, Builder `54f50da`)

- Ada 11 tool: `read_guide`, `read_brief`, `describe_scene`, `describe_element`, `query_region`, `measure`, `check_model`, `get_floor_plan`, `edit_model`, `model_ops`, `undo`. Tool berjalan di tab Editor milik owner; Builder hanya meneruskan.
- **Agent tidak bisa melihat model 3D.** Semua bacaan berupa teks atau denah. Keputusan lama A19 melarang keluaran gambar, tapi hanya untuk Fase 1.
- `model_ops` maksimal 32 operasi per panggilan dan 256 KiB per permintaan; `edit_model` maksimal 64 perubahan. `model_ops` menolak menyentuh rumah buatan `edit_model` (`MANAGED_MODULE`).
- Operasi yang ada: rectangle, face loop, push-pull, group/component, erase, transform dengan copy dan array, scale, unique, explode, offset, curve, follow-me, paint warna, tag, aset, guide.
- **Ada tapi tersembunyi:** agent sebenarnya bisa flip (`scale` dengan faktor negatif) dan rotate (`transform` dengan `radial`), tapi panduan `freeform` tidak menjelaskan keduanya. Celah seperti ini juga termasuk batas sistem.
- Belum ada: boolean solid (union, subtract, intersect), intersect faces, tekstur dan posisi UV, soften/smooth edge, sembunyikan dan kunci edge atau face, section plane, dimensi dan teks, dan scene lewat agent.
- Kernel boolean `manifold-3d` sudah terpasang untuk dinding. `packages/viewport/src/renderer-host.ts` sudah bisa menghasilkan PNG dari canvas.
- Riset 597 fitur SketchUp ada di `<DOCS>/research/`; 575 di antaranya belum diaudit terhadap Editor.
- WP-10 (tombol Execute) lolos review kode dan sudah digabung dengan `main`. Merge-nya menunggu WP-07, yang sekarang juga bagianmu.

## Tugas, berurutan

**0 · Akses dan review.** Kamu belum punya akses push ke `sibambo-bomc-builder`. Minta ke Kais; jangan fork. Sambil menunggu, review [Editor 46](https://github.com/KaisAbiyyi/sibambo-editor/pull/46) (WP-01), termasuk commit `98c25d7` buatan reviewer. 

**WP-07 · Penyusun brief, lalu WP-10.** Pindahan dari Nazar, karena WP-10 milikmu menunggu ini.
- Kontraknya sudah beku di PLAN SIB-EXP-ONBOARD-001 v1.1: C-S4, C-S5, dan C-P1. Ikuti persis, termasuk tes T5 dan T6.
- Perbaiki juga satu temuan review: `skipStage` di `tahap-2/+page.svelte` harus mengubah `siteFacts` menjadi `skipped`, supaya fakta tapak lama tidak ikut tercetak. Tambahkan tesnya.
- Selesai kalau `design-brief.md` tertulis sebelum `active.json`, dan `read_brief('narrative')` dari Builder PR 104 bisa membacanya.
- Setelah WP-07 merged, rebase WP-10 dan selesaikan. Jangan merombak tampilannya; itu bagian Nazar.

**WP-16 · Audit batas sistem.** Hasilnya tabel dan tes, bukan fitur:
- Daftar setiap hal yang membuat agent tidak bisa mewujudkan niatnya: batas jumlah, batas ukuran, operasi yang hilang, data yang tidak bisa dibaca, kemampuan yang ada tapi tidak tertulis di panduan, dan pesan error yang tidak menjelaskan jalan keluar.
- Untuk setiap baris: lokasi kode, nilai sekarang, alasan batas itu ada, hasil ukur bila dinaikkan, dan usulan (hapus, naikkan, pecah otomatis, atau pertahankan).
- Tes berbasis skrip yang membangun rumah contoh besar dan mencatat batas mana yang kena duluan. Tanpa LLM.
- Tabel **kesetaraan** aksi Editor lawan operasi MCP. Tes gagal kalau ada aksi baru di satu sisi saja.

**WP-17 · Mata untuk agent.** Tulis PLAN untuk tool baca `render_view`, yang mengembalikan PNG dari tab Editor. Arah kamera: preset (iso, depan, atas, mata manusia) atau posisi bebas; opsi fokus ke elemen, potongan, dan ukuran gambar. Kamera owner tidak boleh bergerak. PLAN ini mencabut A19 untuk jalur lokal, jadi Kais harus menyetujuinya secara eksplisit. Tentukan juga perilaku saat tab tersembunyi dan apakah gambar ikut direkam di log sesi.

**WP-18 · Operasi modeling ala SketchUp.** Setiap operasi masuk ke kernel bersama, lalu dipakai UI dan `model_ops` sekaligus. Urutan usulan:
1. dokumentasikan flip dan rotate lengkap dengan contoh yang dites, lalu tambah hide dan lock;
2. boolean solid dan intersect faces;
3. tekstur gambar dengan ukuran nyata dan posisi UV;
4. soften/smooth edge, section plane, dimensi dan teks;
5. copy-paste antar model, purge, dan statistik model.

Jangan mengubah `+page.svelte`. Jarwo menyiapkan daftar perintah (command registry) di WP-19; daftarkan tool barumu di sana. Sebelum itu ada, kerjakan kernel dan sisi MCP dulu.

**Riset saja, jangan implementasi:** apakah agent sebaiknya bisa menjalankan skrip di sandbox browser terkunci, seperti Blender MCP. Tulis untung, risiko, dan cara menutup risikonya untuk diputuskan Kais.

## Selesai kalau (per operasi baru)

1. Orang memakainya di Editor dan agent memakainya lewat `model_ops`, dengan hasil geometri yang sama.
2. Satu panggilan agent menjadi satu langkah Undo. Gagal di tengah berarti tidak ada yang berubah.
3. Simpan, buka lagi, lalu lanjut mengedit tetap berjalan.
4. Semua id yang dibuat ada di jawaban tool. Agent tidak perlu menebak.
5. Panduan punya contoh yang dijalankan oleh tes, dan error-nya menyebut jalan keluar.

## Berhenti dan lapor kalau

Kamu perlu melemahkan isolasi kredensial add-on, mengirim model keluar dari komputer owner, atau mengubah format BOMC.

## Laporan pertama yang ditunggu

Verdict PR 46, link PR WP-07, lalu tabel WP-16 yang diurutkan dari batas yang paling menghambat agent.
