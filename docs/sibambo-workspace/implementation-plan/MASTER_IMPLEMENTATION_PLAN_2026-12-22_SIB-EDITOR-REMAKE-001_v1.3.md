# MASTER IMPLEMENTATION PLAN — SIB-EDITOR-REMAKE-001 v1.3

**Sibambo Editor dibangun ulang: kemampuan setara SketchUp, lebih cepat, siap pindah ke Rust, selalu berjalan bersama SILABS**

| Field | Nilai |
|---|---|
| Versi / tanggal | 1.3 / 2026-12-22, Asia/Jakarta |
| Penulis | Claude Opus 5.6 (`claude-opus-5-6`); model Opus yang lebih baru dari Opus 5.5 yang tercantum di `AGENTS.md`, ditugaskan langsung oleh owner |
| Status | **PROPOSED — rencana induk.** Belum boleh dikoding. Setiap WP butuh PLAN sendiri yang FROZEN dan disetujui Kais |
| Delegasi | **NOT SAFE FOR LOWER-CAPABILITY DELEGATION** pada tingkat induk: detail per simbol sengaja diputuskan di PLAN per WP |
| Cakupan | `sibambo-editor`, `sibambo-bomc-builder`, `silabs-generator` |
| Menyerap | WP-04, WP-13…WP-20 (peta di "Work Packages"). WP-01, WP-02, WP-07, WP-10, WP-11, WP-12 tetap berjalan dengan kontrak lamanya |
| Supersedes | [v1.2](MASTER_IMPLEMENTATION_PLAN_2026-12-22_SIB-EDITOR-REMAKE-001_v1.2.md). Sebelumnya [v1.1](MASTER_IMPLEMENTATION_PLAN_2026-12-22_SIB-EDITOR-REMAKE-001_v1.1.md), [v1.0](MASTER_IMPLEMENTATION_PLAN_2026-12-22_SIB-EDITOR-REMAKE-001_v1.0.md). Pembagian WP-13…WP-20 di tiga handoff 2026-12-21; tidak membatalkan PLAN SIB-EXP-ONBOARD-001 v1.1 |
| Data | [Inventaris 623 fitur v2.0](../research/SKETCHUP_FEATURE_INVENTORY_2026-12-22_v2.0.csv) |
| Basis kode | Editor SE-05 `761b44e` (inspeksi pada `8d1b29f`), Builder `1b4af7c` |

Riwayat: v1.3 — arahan Kais: denah dulu, 3D cepat tanpa agent, lalu tombol "Percantik dengan AI"; SILABS menampilkan penampil 3D saja, bukan Editor penuh; web dulu, agent bisa diganti. Ditambahkan D15–D17, WP-34, WP-35, WP-36; WP-33 diperbaiki; tiga penahan AI dikerjakan lebih dulu di [SIB-AI-ENABLE-001](MASTER_IMPLEMENTATION_PLAN_2026-12-22_SIB-AI-ENABLE-001_v1.0.md). v1.2 — arahan Kais: SILABS menjadi aplikasi yang berdiri sendiri, Editor tampil di dalamnya, dan log agent tampil langsung di web; ditambahkan sebagai D14 dan WP-33 di gelombang 1. WP lain tidak berubah. v1.1 — pembagian kerja diubah atas keputusan Kais: Kais dan Alvin memegang sebagian besar WP, Jarwo di pengujian, Nazar di UI; hasil audit WP-16 masuk ke WP-21. Isi teknis, urutan, dan gerbang tidak berubah. v1.0 — terbitan pertama.

## Objective and User-Visible Definition of Done

Arsitek bisa mengerjakan satu rumah dari cerita pemilik sampai gambar kerja tanpa membuka SketchUp, dan agent bisa melakukan hal yang sama lewat MCP.

Selesai berarti Kais, dengan satu proyek nyata, bisa:

1. membuka SILABS saja, menulis cerita, mendapat denah, menggeser dindingnya, langsung melihat 3D-nya, lalu bila mau menekan "Percantik dengan AI" dan membandingkan hasilnya, semuanya di satu halaman tanpa terminal;
2. membuka file BOMC hasil ekspor SketchUp, **mengeditnya**, menyimpan, dan membukanya lagi tanpa kehilangan tekstur, tag, atau scene;
3. memodelkan dengan tangan memakai alat yang urutannya sudah dikenal pengguna SketchUp;
4. mengeluarkan denah, tampak, potongan, dan PDF berskala dari model yang sama;
5. bekerja lancar pada model besar, dibuktikan dengan angka di bagian "Anggaran kinerja".

"Lebih baik dari SketchUp" hanya boleh diklaim per aspek yang sudah diukur berdampingan. Hari ini belum ada pengukuran seperti itu.

## Current-State Findings

**Cakupan fitur** (audit dengan membaca kode sumber, bukan uji pakai):

| | Jumlah | Ada | Sebagian | Belum |
|---|---:|---:|---:|---:|
| Semua fitur | 623 | 49 | 82 | 492 |
| Fitur dasar dan harian saja | 276 | 49 | 73 | 154 |

SketchUp 2027.0 (21 Oktober 2026) menambah tab banyak model, Copy Along, Follow Me dan Solid Tools yang prosedural, arsir potongan, AutoFit, CRS, dan USD ([catatan rilis resmi](https://help.sketchup.com/en/release-notes/sketchup-desktop-20270)). Semuanya sudah masuk inventaris.

**Penghambat di kode sekarang:**

- **BOMC impor tidak bisa diedit.** `validateEditableSubset` di `apps/editor/src/lib/authoring/geometry.ts` hanya menerima dokumen dengan identitas dan label buatan Editor sendiri. File hasil SketchUp jatuh ke mode baca.
- **Penulis BOMC sempit.** Profil `web-core-v1` di `packages/bomc-document` menolak tekstur/UV, tag, scene, dan clip (`UNSUPPORTED_FEATURE`). Pembaca (`packages/e4-import`) sudah mengenal sebagian data itu, penulis belum.
- **Edit mahal.** Edit bentuk memakai `put-mesh` yang mengganti seluruh mesh, dan setiap edit memvalidasi ulang mesh. Pengukuran Jarwo di PLAN SIB-EDITOR-DETAIL-001 v1.2 mencatat sekitar 1,5–1,8 detik per edit untuk ±8.000 face atau ±1 MiB data arsitektur. Skrip dan data mentahnya **belum kami periksa**.
- **Inti bercampur dengan tampilan.** `authoring/{geometry,model,inference}.ts` dan `arch/{model-ops,plan,read-model,perception}.ts` mengimpor `three`. Ini menghalangi pemindahan ke Rust.
- **UI menumpuk.** `src/routes/+page.svelte` 1.822 baris. Banyak alat hanya berupa kolom angka di `ModelingPanel.svelte`, bukan alat di kanvas.
- **Yang sudah baik dan dipakai ulang:** BOMC container, penyimpanan atomik, journal Undo, `scene-runtime` (BatchedMesh/InstancedMesh), boolean `manifold-3d` 3.5.5, tes golden lintas Bun/Node/Chromium, dan 11 tool MCP.

**Fakta ekosistem Rust (22 Desember 2026):**

- `manifold-csg` membungkus Manifold untuk Rust; dukungan `wasm32-unknown-unknown` masih [eksperimental](https://crates.io/crates/manifold-csg). `manifold-rust` 0.19.10 adalah [port Rust murni](https://crates.io/crates/manifold-rust), baru dibuat Juli 2026.
- `wgpu` berjalan di Vulkan, Metal, D3D12, OpenGL, WebGL2, dan WebGPU ([dokumentasi](https://docs.rs/wgpu)).
- `openskp` 1.11.0 membaca dan menulis `.skp` di [Rust murni](https://crates.io/crates/openskp). Akurasi dan lisensinya belum kami uji.

## Root Cause / Gap

Editor tumbuh dari viewer. Alat ditambahkan satu per satu di atas mesh utuh, sehingga setiap fitur baru menambah biaya edit, menambah batas, dan hanya muncul di satu sisi (UI atau agent). Menambah 154 fitur harian di atas fondasi itu akan memperlambat semuanya. Karena itu inti dibangun ulang, sementara Editor lama tetap dipakai sampai penggantinya terbukti setara.

## Locked Architecture Decisions

Berlaku setelah Kais menyetujui rencana ini.

**D1 · Bangun baru di samping yang lama.** Inti baru berada di paket baru. Editor lama tetap berjalan. Satu kemampuan dipindah hanya setelah tes kesetaraannya lulus, lalu kode lamanya dihapus di PR yang sama. Tidak ada peralihan sekaligus.

**D2 · TypeScript sekarang, Rust nanti, kontrak yang sama.** UI tetap Svelte 5 dan inti ditulis dalam TypeScript. WP-21 wajib membuktikan bahwa inti bisa dipindah, dengan mem-port **satu** jalur (validasi topologi) ke Rust dan meluluskan korpus tes yang sama. Port itu bukti, bukan produk.

**D3 · Aturan inti yang siap Rust.** Setiap paket `packages/core-*`:

1. tidak mengimpor Svelte, `three`, DOM, Node, atau API browser;
2. menerima perintah sebagai data biasa dan mengembalikan `Result` berisi delta atau error; tidak melempar exception melewati batas paket;
3. tidak memakai jam, angka acak, locale, atau urutan iterasi yang tidak ditentukan; semuanya diberikan sebagai input;
4. menyimpan geometri sebagai array bertipe dengan handle `u32` dan nomor generasi; ID teks yang stabil disimpan di tabel terpisah;
5. menghitung dengan `f64`; `f32` hanya untuk data gambar;
6. memakai fungsi trigonometri milik inti, karena hasil `Math.sin` bisa berbeda antar mesin;
7. memiliki satu penulis; pembaca memakai snapshot bernomor revisi;
8. mendefinisikan perintah, delta, dan error di **JSON Schema**, sumber tunggal untuk tipe TypeScript sekarang dan tipe Rust nanti.

**D4 · Topologi non-manifold.** Satu edge boleh dipakai lebih dari dua face, seperti di SketchUp. Struktur yang dipakai: vertex, edge, loop, face, dan daftar pemakaian face yang berurutan di sekeliling edge. Struktur half-edge biasa tidak cukup.

**D5 · Edit lokal.** Biaya edit mengikuti jumlah elemen yang disentuh, bukan ukuran model. Validasi hanya memeriksa daerah yang berubah dan tetangganya. Validasi penuh berjalan saat menyimpan dan di latar belakang.

**D6 · Satu perintah, tiga pintu.** Setiap kemampuan adalah satu entri di *command registry* dan satu perintah inti. Toolbar, pintasan, dan MCP memanggil perintah yang sama. Tes gagal bila perintah hanya terdaftar di satu sisi tanpa pengecualian tertulis.

**D7 · Lapisan bentuk.** Elemen parametrik (dinding, atap, komponen prosedural) menyimpan resepnya; mesh adalah hasilnya. Edit bebas pada elemen parametrik harus eksplisit lewat "Jadikan geometri bebas", dan bisa di-Undo.

**D8 · Boolean di balik satu antarmuka** `SolidKernel`. Sekarang `manifold-3d`. Pilihan Rust diputuskan di WP-32 memakai korpus yang sama.

**D9 · Render menerima delta.** Inti mengirim paket gambar (posisi, indeks, material, edge, instance). `three` memakainya sekarang, `wgpu` bisa memakainya nanti. Renderer tidak pernah menjadi pemilik data model.

**D10 · BOMC tetap format utama dan bertambah secara aditif.** File lama selalu terbuka. Data yang tidak dikenal disimpan utuh, atau Editor menolak menyimpan sambil menyebut apa yang akan hilang. Tidak ada kehilangan diam-diam. Rooms dan Benchmark harus tetap bisa membuka file baru.

**D11 · Batas harus terlihat.** Penolakan menyebut nama batas, nilai sekarang, nilai maksimum, dan jalan keluar.

**D12 · SILABS selalu ikut.** WP Editor baru selesai bila pasangan SILABS-nya juga selesai (tabel di "Pasangan SILABS"). Rilis keduanya memakai satu manifes kemampuan yang sama.

**D13 · Dibuat dari nol.** Yang ditiru adalah kemampuan dan urutan kerja, dari dokumentasi publik. Kode, ikon, tampilan, tekstur, dan aset SketchUp tidak disalin. Pustaka pihak ketiga dicek lisensinya sebelum masuk.

**D14 · SILABS berdiri sendiri** (arahan Kais, 2026-12-22). Pemilik hanya membuka SILABS. SILABS yang menyalakan relay dan Editor, menyambungkannya, dan menjalankan agent. Terminal dan halaman "Siapkan" bukan bagian dari alur normal. Ini tidak menunggu aplikasi desktop WP-32.

**D15 · Denah dulu, 3D cepat, AI opsional** (arahan Kais, 2026-12-22). Agent membuat dan merevisi denah. Aplikasi membuat 3D dari denah, aturan, dan pustaka komponen, tanpa agent dan tanpa token. "Percantik dengan AI" adalah pilihan pemilik setelahnya. Hasil AI selalu **versi baru**; rumah cepat tidak pernah ditimpa. Dua tingkat: **Jaga denah** (bawaan) dan **Bebas**. Bila denah berubah kemudian, versi AI disimpan dan ditandai memakai denah lama; tidak ada penggabungan otomatis di versi pertama.

**D16 · SILABS menampilkan penampil, Editor untuk arsitek.** Pemilik mengedit lewat denah dan pilihan material, bukan lewat alat 3D. Editor penuh tetap ada terpisah dan membuka dokumen yang sama.

**D17 · Web dulu, mesin agent bisa diganti.** Claude Code adalah pembuktian. Produk aslinya memakai API dengan agent harness sendiri di server. Karena itu log, langkah, balasan, dan tombol Berhenti memakai satu bentuk kejadian milik kita; Claude Code hanya salah satu adaptornya. Desktop menyusul dengan UI yang sama.

## Data and Control Flow

Sekarang: alat UI atau agent → bangun ulang mesh → validasi seluruh mesh → journal → proyeksi scene → `three`.

Tujuan:

```
Toolbar / pintasan / kanvas ─┐
MCP (Claude Code, dll.) ─────┼─> command registry ─> inti (worker): transaksi atomik
SILABS (brief, program) ─────┘                          │
                                 ┌──────────────────────┼───────────────────┐
                                 v                      v                   v
                          journal + Undo         delta gambar         snapshot baca
                                 │                      │                   │
                          penulis BOMC           renderer (three→wgpu)  denah, ukur, MCP
```

Satu transaksi gagal berarti tidak ada yang berubah. Satu panggilan agent menjadi satu langkah Undo.

## Change Surface

| Jenis | Isi |
|---|---|
| Harus berubah | Paket baru `packages/core-*`; `apps/editor/src/lib/{authoring,arch,agent,ui}`; `packages/{bomc-document,e4-import,viewport,scene-runtime}`; Builder `service/` dan panduan; `silabs-generator` sesuai pasangan |
| Bersyarat | Section BOMC baru, hanya setelah PLAN WP-22 disetujui |
| Hanya dibaca | `bom_engine_plugin`, `model-eval`, `model-viewer` |
| Tidak boleh berubah | Producer E4 dan RBZ; `sibambo-rooms`; `sibambo-benchmark`; isolasi kredensial add-on; aturan bahwa LLM hanya diuji owner |

## Implementation Contracts

Kontrak ini mengikat antar-WP. Isi per simbol ditulis di PLAN masing-masing.

- **Perintah:** `{ id, args, baseRevision }` → `Result<{ revision, delta, createdIds, warnings }, { code, limit?, current?, max?, fix }>`. `baseRevision` yang kedaluwarsa menghasilkan `STALE_REVISION`; tidak ada penggabungan otomatis.
- **Preview dan commit:** keduanya memakai target inference yang sama. Preview tidak menyentuh dokumen. Nilai yang diketik mengalahkan snap.
- **Korpus kesetaraan:** folder berisi log perintah JSON, hasil JSON, dan hash. Dijalankan oleh TypeScript di Bun, Node, dan Chromium, lalu oleh Rust.
- **Manifes kemampuan** (`editor-capabilities.json`): dihasilkan dari registry; berisi id perintah, versi, batas, dan jenis elemen. Builder memakainya untuk tool, SILABS memakainya untuk tahu apa yang bisa dijanjikan ke pemilik.

### Anggaran kinerja (usulan, dikunci setelah baseline WP-21)

Diukur di laptop owner, build produksi, dengan p95 dan minimal 30 ulangan.

| Ukuran | Target usulan |
|---|---|
| Preview saat menyeret | ≤ 16 ms per frame |
| Commit edit lokal pada model 100.000 face | ≤ 50 ms |
| Memilih objek pada 1 juta segitiga | ≤ 8 ms |
| Orbit pada 1 juta segitiga | ≥ 60 fps |
| Undo | ≤ 50 ms |
| Autosave | tidak menahan input lebih dari 16 ms |
| Memori setelah 1.000 edit lalu Undo semua | kembali ke ≤ 110% nilai awal |

Baseline sekarang harus diukur dulu. Target yang tidak tercapai dilaporkan gagal dan diputuskan Kais; tidak dilonggarkan oleh pelaksana.

## Invariants

- I1. File BOMC lama yang hari ini terbuka tetap terbuka.
- I2. Simpan → buka → simpan menghasilkan isi logis yang identik.
- I3. Menyimpan file impor tanpa mengedit menghasilkan byte yang sama.
- I4. Log perintah yang sama menghasilkan hash yang sama di semua runtime.
- I5. Transaksi gagal tidak mengubah revisi, journal, atau gambar.
- I6. ID elemen yang tidak disentuh tidak berubah.
- I7. Tidak ada impor `three`, Svelte, atau DOM di `packages/core-*` (dicek CI).
- I8. Setiap perintah UI punya padanan MCP, atau tertulis di daftar pengecualian beserta alasannya.
- I9. Denah, potongan, dan 3D berasal dari geometri yang sama; pintu tertutup di 3D.
- I10. Mengubah kamera, gaya, atau visibilitas tidak menjalankan ulang kernel geometri.

## Edge Cases and Failure Semantics

| Kasus | Perilaku |
|---|---|
| Face sangat kecil atau hampir sejajar | Ditolak dengan lokasi dan toleransi; dokumen utuh |
| Mengedit satu instance komponen | Mengubah semua instance; pilihan "Jadikan unik" selalu terlihat |
| Solid tidak tertutup saat boolean | Ditolak, celahnya ditunjukkan di kanvas |
| Data BOMC tak dikenal | Dibawa utuh; bila elemen terkait diedit sampai data itu tidak sah, minta konfirmasi |
| Tab ditutup atau crash | Snapshot terakhir ditawarkan saat dibuka lagi |
| Agent dan orang mengedit bersamaan | Revisi yang terlambat ditolak dengan `STALE_REVISION` |
| Model melebihi anggaran | Tetap terbuka dengan peringatan dan daftar penyumbang terbesar |
| GPU atau WebGL hilang | Dokumen aman di worker; gambar dibangun ulang |

## Work Packages

Enam belas paket besar. **Dikerjakan sekarang, sebelum yang lain:** [SIB-AI-ENABLE-001](MASTER_IMPLEMENTATION_PLAN_2026-12-22_SIB-AI-ENABLE-001_v1.0.md) — edit cepat, `render_view`, dan tekstur pada Editor yang ada. Setelah itu uji A/B/C Cibodas oleh Kais (WP-36).

### Pembagian kerja

| Orang | Peran | WP |
|---|---|---|
| **Kais** | Inti, file, isi bangunan | WP-21, WP-22, WP-25, WP-27, WP-29, WP-32, WP-35 |
| **Alvin** | Alat, viewport, agent, gambar kerja | WP-23, WP-24, WP-26, WP-28, WP-31, WP-33, WP-34, WP-36, WP-30 langkah 1 dan sisi perilaku langkah 3 |
| **Jarwo** | Penguji semua WP | Baseline, korpus, fixture, tes browser, uji ulang PR, laporan bug |
| **Nazar** | UI saja, bobot setengah | WP-30 langkah 2 dan tampilan langkah 3; WP-11 dan tampilan WP-33, WP-34, WP-36 di SILABS |

Kais dan Alvin tetap menulis tes unit untuk kodenya sendiri. Jarwo menulis tes penerimaan dari kontrak WP, bukan dari kodenya. WP belum selesai sebelum Jarwo mengulang tesnya di commit yang sama dan melaporkan hasilnya. **Uji perilaku agent dengan LLM tetap hanya oleh Kais.**

Pembagian WP antara Kais dan Alvin adalah usulan penulis berdasarkan file yang sudah mereka pegang; Kais yang menetapkan.

### WP-21 · Inti baru dan pembuktian kinerja

**Repo:** editor. **Pelaksana:** Kais; baseline kinerja (langkah 1) oleh Jarwo. **Penguji:** Jarwo. **Risiko:** tinggi. **Bergantung:** persetujuan rencana ini. **Review:** wajib.

1. Baseline kinerja Editor sekarang, dengan skrip dan data mentah yang bisa diulang.
2. JSON Schema untuk perintah, delta, dan error.
3. Topologi D4, transaksi atomik, journal berisi perubahan lokal, validasi daerah.
4. Korpus kesetaraan; perintah pertama: garis, face, push/pull, hapus, pindah.
5. Command registry sebagai data (tanpa UI).
6. Port Rust satu jalur (D2) yang meluluskan korpus.

**Masukan dari audit WP-16** ([review](../implementation-review/IMPLEMENTATION_REVIEW_2026-12-22_SIB-MCP-DEPTH-001-ALVIN-PR46-PR3-PR49_v1.0.md)): batas yang kena lebih dulu pada rumah 48 ruang adalah 64 perubahan per panggilan, 128 elemen per modul, dan 32 operasi per panggilan. Yang paling penting adalah waktu: 32 persegi freeform butuh 10,3 detik di mesin Alvin dan 13,7 detik di mesin reviewer, jadi **biaya edit harus turun dulu sebelum batas dinaikkan**. Error batas harus membawa nilai sekarang, yang diminta, maksimum, satuan, dan jalan keluar.

**Bukti selesai:** I4–I7 lulus; anggaran kinerja diukur; laporan jujur untuk target yang gagal.

### WP-22 · BOMC yang benar-benar bisa diedit

**Repo:** editor, builder. **Pelaksana:** Kais. **Penguji:** Jarwo. **Risiko:** tinggi. **Bergantung:** WP-21 langkah 3.

- Membuka file hasil SketchUp sebagai dokumen yang bisa diedit, bukan mode baca.
- Penulis BOMC untuk tekstur, UV, tag, scene, potongan, edge halus/tersembunyi, dan data tak dikenal.
- Autosave ke penyimpanan browser, pemulihan setelah crash, riwayat versi, template, satuan.
- 22 fitur inventaris.

**Bukti selesai:** I1–I3 pada kumpulan file nyata milik proyek; Rooms dan Benchmark tetap membuka hasilnya. **Berhenti bila** Rooms atau Benchmark gagal membuka file baru.

### WP-23 · Menggambar dan mengubah bentuk

**Repo:** editor, builder. **Pelaksana:** Alvin. **Penguji:** Jarwo. **Risiko:** sedang. **Bergantung:** WP-21. **Menyerap:** WP-18 butir 1 dan 5.

- Semua alat langsung di kanvas: garis, freehand, persegi, persegi miring, lingkaran, poligon, empat jenis busur, push/pull, offset, move, rotate, scale, flip, array, follow me, penghapus.
- Seleksi titik, kotak, silang, lasso, klik ganda dan tiga.
- Inference lengkap: titik tengah, pusat, perpotongan, sejajar, tegak lurus, singgung, dari titik; kunci arah.
- Ketik angka saat menggambar; tape, busur derajat, garis dan titik bantu; sumbu gambar; salin-tempel antar model.
- 115 fitur inventaris.

**Bukti selesai:** tes gerakan cepat di browser menunjukkan preview dan commit pada titik yang sama.

### WP-24 · Solid, permukaan, dan bentuk prosedural

**Repo:** editor, builder. **Pelaksana:** Alvin. **Penguji:** Jarwo. **Risiko:** tinggi. **Bergantung:** WP-23. **Menyerap:** WP-18 butir 2 dan soften/smooth.

- Union, subtract, trim, intersect, split, outer shell; perpotongan face; pemeriksa dan perbaikan solid.
- Soften/smooth, balik dan samakan arah face, chamfer, fillet.
- Komponen prosedural yang tetap bisa diubah: Copy Along, Follow Me banyak profil, solid, AutoFit, parameter dan rumus, titik sambung.
- Terrain: dari kontur, smoove, stamp, drape.
- 74 fitur inventaris, termasuk rilis 2027.

### WP-25 · Susunan model, material, dan pustaka

**Repo:** editor, builder. **Pelaksana:** Kais. **Penguji:** Jarwo. **Risiko:** sedang. **Bergantung:** WP-22. **Menyerap:** WP-18 butir 3 dan hide/lock.

- Group dan komponen lengkap, kunci, sembunyikan, isolasi, ganti komponen.
- Outliner pohon, folder tag, warna per tag, Entity Info.
- Material gambar berukuran nyata, posisi UV, PBR, ambil contoh material. Tekstur prosedural bawaan sudah lebih dulu di SIB-AI-ENABLE-001; WP ini menambah gambar milik pengguna.
- Pustaka aset lokal yang menampilkan biaya aset sebelum dipasang; purge dan statistik.
- 84 fitur inventaris.

### WP-26 · Viewport, tampilan, dan mata agent

**Repo:** editor, builder. **Pelaksana:** Alvin. **Penguji:** Jarwo. **Risiko:** tinggi. **Bergantung:** WP-21 delta gambar. **Menyerap:** WP-17 dan section plane dari WP-18.

- Pemilihan cepat dengan BVH, gambar bertahap, instancing, edge bergaya SketchUp.
- Kamera lengkap: enam sisi, proyeksi paralel, dua titik, zoom jendela, jalan di dalam ruang, touchpad.
- Gaya, bayangan menurut lokasi dan jam, ambient occlusion, latar, kabut.
- Section plane dengan isi dan arsir; scene dan animasi.
- **`render_view`**: versi pertamanya dikerjakan lebih dulu di SIB-AI-ENABLE-001 atas arahan Kais; WP ini menambah gaya, bayangan, dan potongan berarsir.
- 80 fitur inventaris.

### WP-27 · Elemen bangunan yang detail

**Repo:** editor, builder. **Pelaksana:** Kais. **Penguji:** Jarwo. **Risiko:** tinggi. **Bergantung:** WP-22 (tempat simpan data). **Menyerap:** WP-04, WP-13, WP-14, WP-15.

- Katalog material → tipe rakitan → elemen. PLAN SIB-EDITOR-DETAIL-001 direvisi ke v1.3 oleh Kais, dengan skrip dan data ukur dari Jarwo, sesuai [review](../implementation-review/IMPLEMENTATION_REVIEW_2026-12-22_SIB-EDITOR-DETAIL-001-PLAN-v1.2_v1.0.md) dan menjadi bagian pertama WP ini.
- Dinding berlapis; pintu dan jendela dengan kusen, daun, kaca, dan perangkat keras.
- Atap, tangga, railing, plafon, kanopi, pagar, planter, skylight.
- Kolom, balok, sloof, ring balk, pondasi. Setiap angka membawa sumber; **angka SNI tidak boleh dikarang**.
- Ini bagian yang tidak dimiliki SketchUp secara bawaan, jadi tidak dihitung di inventaris.

### WP-28 · Gambar kerja dan laporan

**Repo:** editor, silabs. **Pelaksana:** Alvin. **Penguji:** Jarwo. **Risiko:** tinggi. **Bergantung:** WP-26 section, WP-27.

- Dimensi dan teks yang mengikuti model; denah, tampak, potongan; garis tersembunyi vektor.
- Lembar kertas, skala, kop, viewport tertaut, alat gambar 2D, tabel.
- PDF, cetak berskala, laporan luas dan jumlah.
- 66 fitur inventaris.

### WP-29 · Pertukaran file dan lokasi

**Repo:** editor. **Pelaksana:** Kais. **Penguji:** Jarwo. **Risiko:** tinggi. **Bergantung:** WP-22, WP-25.

- Urutan: GLB/OBJ/STL → DXF/DWG → SKP → IFC → USD, PDF, citra, Revit.
- SKP lewat `openskp` hanya setelah uji akurasi dan lisensi pada file nyata.
- Setiap impor dan ekspor menampilkan daftar data yang tidak terbawa.
- Lokasi, citra dan terrain tapak, koordinat proyek (CRS).
- 47 fitur inventaris.

### WP-30 · Ruang kerja dan pengalaman pakai

**Repo:** editor. **Pelaksana:** langkah 1 Alvin; langkah 2 Nazar; langkah 3 Nazar (tampilan) dan Alvin (perilaku). **Penguji:** Jarwo. **Risiko:** sedang. **Bergantung:** PR 46 dan 41 untuk langkah 1. **Menyerap:** WP-19 dan WP-20.

1. Pecah `+page.svelte` menjadi komponen tanpa mengubah tampilan (WP-19 lama).
2. Desain baru dari Nazar, dinilai, lalu dipilih Kais (WP-20 lama).
3. Pencarian perintah, pintasan yang bisa diubah, toolbar yang bisa disusun, tab banyak model, bahasa Indonesia dan Inggris, bantuan per alat, tema, aksesibilitas.

35 fitur inventaris. Bobot Nazar tetap setengah dan hanya UI.

### WP-31 · MCP setara penuh dan jembatan SILABS

**Repo:** builder, editor, silabs. **Pelaksana:** Alvin. **Penguji:** Jarwo. **Risiko:** sedang. **Bergantung:** langkah 1–2 tidak menunggu apa pun. **Menyerap:** WP-16.

1. WP-07 lalu WP-10 selesai dengan kontrak beku lamanya.
2. Audit semua batas yang menghalangi agent; hasilnya menjadi masukan WP-21.
3. Tool MCP dan panduan dihasilkan dari command registry; tes kesetaraan UI dan MCP.
4. Manifes kemampuan dibaca SILABS; hasil model kembali ke SILABS (luas, ruang yang belum terpenuhi, gambar).
5. Setiap WP lain menambah tool dan panduannya di WP itu sendiri; WP-31 menjaga aturannya.

6 fitur inventaris, ditambah seluruh kesetaraan.

### WP-32 · Aplikasi desktop Rust

**Repo:** ditentukan nanti. **Pelaksana:** Kais. **Penguji:** Jarwo. **Risiko:** tinggi. **Bergantung:** WP-21…WP-26 selesai dan stabil. **Belum dimulai.**

- Port inti ke Rust jalur demi jalur, setiap jalur lulus korpus.
- Kandidat cangkang: Tauri dengan UI Svelte yang sama. Kandidat viewport: `wgpu`. Menumpuk surface `wgpu` di bawah webview adalah risiko terbuka, jadi dibuktikan dulu sebelum dipilih.
- SILABS dan Editor hadir dalam satu aplikasi; file dan MCP lokal tanpa launcher.

### WP-33 · SILABS satu aplikasi dengan log agent langsung

**Repo:** silabs, editor. **Pelaksana (usulan):** Alvin, dengan tampilan panel dari Nazar. **Penguji:** Jarwo; Execute dengan agent sungguhan oleh Kais. **Risiko:** sedang. **Bergantung:** WP-10 (sudah merged) dan PR 41 (sambung ulang otomatis). Tidak menunggu WP-21.

Hasil: tekan **Mulai desain**, halaman berganti ke denah yang sedang dibuat, lalu **penampil 3D tanpa alat Editor**, dengan log langsung agent di kanan.

1. **Nyala sendiri.** Server SILABS menjalankan relay dan Editor di latar belakang tanpa jendela terminal, memakai ulang yang sudah menyala, dan hanya mematikan yang dinyalakannya sendiri. Kegagalan tampil di halaman beserta tombol coba lagi.
2. **Sambung sendiri.** Di mode lokal, masuk dan "Hubungkan agent" terjadi otomatis dan dokumen baru dibuat bila belum ada. Mode non-lokal tidak berubah.
3. **Satu halaman.** Editor dalam mode penampil (tanpa toolbar, panel, dan alat) tampil di dalam SILABS. Temuan kode: `apps/editor/svelte.config.js` memasang `frame-ancestors 'none'`, jadi Editor sekarang menolak ditampilkan di halaman lain. Izin dibuka hanya untuk alamat SILABS di loopback pada build demo lokal. SILABS dan Editor harus memakai nama host yang sama, supaya sesi login Editor tidak diblokir browser.
4. **Log agent di web, mesin bisa diganti (D17).** SILABS menjalankan CLI agent tanpa terminal dan membaca keluaran terstrukturnya. Claude Code: `-p --output-format stream-json --input-format stream-json`. Codex: `exec --json`. Antigravity (`agy`) terpasang, tetapi keluaran terstrukturnya **belum terbukti**; bila tidak ada, PLAN rinci memutuskan antara terminal tertanam dan menunda Antigravity.
5. **Panel kanan.** Pesan agent, langkah yang sedang dikerjakan dengan nama yang dimengerti pemilik, waktu, error, kolom balas, dan tombol Berhenti. Muat ulang halaman tidak menghentikan agent dan log tetap ada.
6. **Izin.** Agent hanya memakai tool Sibambo. Permintaan lain ditolak dan terlihat di log. Token relay tidak pernah masuk ke log atau browser.

Yang perlu dicek sebelum dibagikan ke orang lain: aturan pemakaian tiap CLI bila dibungkus aplikasi lain. Untuk uji lokal, yang dipakai adalah CLI dan akun milik Kais sendiri.

**Gerbang:** dari komputer yang baru menyala, Kais membuka SILABS, menekan Mulai desain, dan rumah terbentuk di halaman itu tanpa menyentuh terminal.

### WP-34 · Denah interaktif

**Repo:** silabs, editor. **Pelaksana (usulan):** Alvin, tampilan dari Nazar. **Penguji:** Jarwo. **Risiko:** sedang. **Bergantung:** SIB-AI-ENABLE-001; WP-33 untuk tampil di SILABS.

- Geser dinding dan ukuran ruang, pindah dan ubah pintu/jendela, tambah dan hapus, ketik angka, Undo. Dinding yang bersambung ikut bergerak.
- Setiap perubahan memakai perintah `edit_model` yang sama dengan agent, jadi 3D ikut berubah.
- Pemeriksaan denah: ruang tanpa pintu, kamar tanpa jendela, ruang terlalu kecil, ruang di brief yang belum ada.
- Pemilik dan agent tidak mengedit bersamaan; editan pemilik setelah denah jadi dianggap keputusan pemilik.

### WP-35 · 3D cepat dan pustaka komponen

**Repo:** editor, silabs. **Pelaksana (usulan):** Kais. **Penguji:** Jarwo. **Risiko:** sedang. **Bergantung:** SIB-AI-ENABLE-001 (tekstur).

- Atap pelana dan limasan dari garis luar; pintu, jendela, dan kusen dari pustaka yang mengikuti ukuran lubang; paket gaya; furnitur menurut jenis ruang.
- Pilih material per dinding, lantai, dan atap lewat UI tanpa agent. Riset jenis material dan sumber aset termasuk di sini.
- Deterministik: denah dan paket gaya yang sama menghasilkan model yang sama.
- Bentuk yang tidak didukung ditolak dengan alasan dan jatuh ke atap datar, bukan bentuk rusak.

### WP-36 · Percantik dengan AI

**Repo:** silabs, editor, builder. **Pelaksana (usulan):** Alvin, tampilan dari Nazar. **Penguji:** Jarwo; perilaku agent oleh Kais. **Risiko:** tinggi. **Bergantung:** SIB-AI-ENABLE-001, lalu hasil uji A/B/C.

1. **Uji dulu (Kais).** Brief Cibodas yang sama: A = 3D cepat; B = A lalu dipercantik AI; C = AI bebas dari nol. B ≥ C → alur ini dipakai. C jauh lebih bagus → mode Bebas mulai dari cerita, bukan dari rumah cepat.
2. Tombol, pilihan bagian (fasad, atap, interior, taman, semua), kolom keinginan, tingkat Jaga denah/Bebas.
3. Versi: simpan, bandingkan sebelum dan sesudah, pakai, ulangi, kembali.
4. "Jaga denah" dijaga oleh pemeriksaan aplikasi (ruang dan ukuran sama), bukan hanya oleh kalimat perintah.

### Peta dari WP lama

| WP lama | Sekarang |
|---|---|
| WP-01, WP-02 | Tetap; menunggu tes Kais |
| WP-04, WP-13, WP-14, WP-15 | WP-27 |
| WP-07, WP-10 | Tetap; langkah pertama WP-31 |
| WP-11 | Tetap; desain SILABS Nazar |
| WP-12 | Tetap; uji pembanding owner |
| WP-16 | WP-31 langkah 2 |
| WP-17 | WP-26 |
| WP-18 | WP-23, WP-24, WP-25, WP-26, WP-28 |
| WP-19, WP-20 | WP-30 |

### Urutan

| Gelombang | Editor | SILABS | Bisa paralel |
|---|---|---|---|
| 0 · Bereskan | WP-01, WP-02 | WP-07, WP-10 | Ya |
| 0b · Buka penahan AI | **SIB-AI-ENABLE-001**, lalu uji A/B/C | — | Tidak |
| 1 · Fondasi | WP-21, WP-30 langkah 1, WP-35 | **WP-33**, **WP-34**, WP-36, WP-31 langkah 1–2, desain WP-11 | Ya, file berbeda |
| 2 · Bisa dipakai | WP-22, WP-23, WP-26 | WP-11 koding, WP-31 langkah 3–4 | Ya, setelah kontrak WP-21 beku |
| 3 · Kaya | WP-24, WP-25, WP-27, WP-30 langkah 2–3 | material, program ruang, lokasi | Sebagian |
| 4 · Profesional | WP-28, WP-29 | gambar kerja dan berkas untuk pemilik | Ya |
| 5 · Desktop | WP-32 | SILABS di aplikasi yang sama | Tidak |

### Pasangan SILABS

| WP | Yang ikut maju di `silabs-generator` |
|---|---|
| WP-21 | Membaca manifes kemampuan, sehingga brief tidak menjanjikan yang belum bisa dibuat |
| WP-22 | Proyek SILABS menyimpan tautan ke BOMC-nya dan versinya |
| WP-23 | Batas tapak dan ukuran ruang dari brief muncul sebagai garis bantu awal |
| WP-24 | Kemiringan tapak dari cerita menjadi terrain awal |
| WP-25 | Selera material pemilik menjadi pustaka awal proyek |
| WP-26 | Gambar model tampil di SILABS; arah matahari dari lokasi proyek |
| WP-27 | Program ruang dicocokkan dengan model: ruang mana yang kurang atau salah ukuran |
| WP-28 | Denah dan luas tampil untuk pemilik; PDF bisa diunduh |
| WP-29 | Lokasi dari peta SILABS dipakai Editor |
| WP-30 | Satu bahasa desain; tombol bolak-balik antara cerita dan model |
| WP-31 | Execute, brief, dan hasil kembali ke pemilik |
| WP-32 | Versi desktop dari alur WP-33 |
| WP-33…WP-36 | Seluruh alurnya hidup di SILABS |

### Belum dijadwalkan (94 fitur)

Point cloud, scan ruang, Gaussian splat, analisis energi dan daylight, render fotorealistik dan render AI, kolaborasi cloud, iPad dan AR, API plugin, Dynamic pricing, kamera film. Tetap tercatat sebagai `NANTI` di inventaris. Alasannya: tidak dibutuhkan untuk menyelesaikan satu rumah dari cerita sampai gambar kerja.

## Test and Verification Contract

| Jenis | Yang dibuktikan |
|---|---|
| STATIC | I7; registry lengkap; schema sesuai tipe |
| UNIT | Korpus kesetaraan; topologi termasuk edge dengan tiga face atau lebih, lubang ganda, dan ukuran mm |
| INTEGRATION | I1–I3 dengan file nyata; protokol MCP memakai skrip, **tanpa LLM** |
| BROWSER | Alur kerja lengkap per WP; preview sama dengan commit; aksesibilitas |
| PERFORMANCE | Tabel anggaran, dengan p95 dan data mentah |
| MANUAL | Kartu tes Kais per WP |
| ULANG | Jarwo mengulang semua tes di atas pada commit yang akan di-merge |

Fixture wajib: denah tidak beraturan berlubang, rumah dua lantai dengan komponen berulang, satu file SketchUp nyata bertekstur, dan satu model besar. Tes pada kotak sederhana tidak cukup sebagai bukti.

## Expected Final Diff

Paket `core-*` baru, `authoring/` dan `arch/` lama yang menyusut, registry sebagai satu sumber, dan perubahan pasangan di dua repo lain. Tanda melenceng: `three` muncul di inti, tool MCP ditulis tangan di luar registry, format BOMC berubah tanpa PLAN, atau file Producer, Rooms, dan Benchmark ikut berubah.

## Checkpoints

| CP | Syarat |
|---|---|
| CP-A | Kais menyetujui rencana ini, pelaksana, dan D2 |
| CP-B | WP-21: baseline ada, kontrak beku, korpus lulus di TypeScript dan satu jalur Rust. **WP-22, 23, dan 26 tidak dimulai sebelum ini** |
| CP-C | File SketchUp nyata: buka → edit → simpan → buka, tanpa kehilangan data |
| CP-D | Rumah dibuat dengan tangan dan oleh agent; Kais menilai keduanya |
| CP-E | Gambar kerja satu rumah diterima Kais |
| CP-F | Bukti risiko viewport desktop sebelum WP-32 dibangun |

## Stop Conditions

Berhenti dan lapor bila: Rooms atau Benchmark gagal membuka file baru; hash berbeda antar runtime; anggaran kinerja meleset lebih dari dua kali setelah optimasi yang direncanakan; pustaka pihak ketiga berlisensi tidak cocok; atau dua WP perlu mengubah file yang sama.

## Manual Gates

| Pemilik | Uji | Hasil yang diharapkan |
|---|---|---|
| Kais | Buka file SketchUp miliknya, ubah satu dinding, simpan, buka lagi | Perubahan ada, tekstur dan tag utuh |
| Kais | Gambar kamar 3×4 m hanya dengan mouse dan angka | Ukuran tepat, tanpa membuka panel |
| Kais | Execute dari SILABS dengan agent miliknya | Editor dan log agent tampil di satu halaman, model muncul, terminal tidak dibuka |
| Kais | Bandingkan tugas yang sama di SketchUp | Waktu dan jumlah kesalahan dicatat |

## Executor Completion Report Requirements

Setiap WP melaporkan file dan commit, penyimpangan dari PLAN, tes dan hasilnya, angka kinerja sebelum dan sesudah, klaim yang belum terbukti, status pasangan SILABS, dan **User Test Card**.

## Keputusan yang ditunggu dari Kais

1. Setuju dengan 13 WP dan urutannya, termasuk WP-33 di gelombang 1?
2. Setuju inti ditulis dalam TypeScript dulu dengan bukti port Rust (D2)? Rekomendasi: ya.
3. Setuju agent boleh menerima gambar model di jalur lokal (`render_view`, WP-26)?
4. Setuju dengan pembagian WP antara Kais dan Alvin?
