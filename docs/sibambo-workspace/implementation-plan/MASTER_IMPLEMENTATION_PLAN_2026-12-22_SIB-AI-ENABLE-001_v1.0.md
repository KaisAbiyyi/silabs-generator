# MASTER IMPLEMENTATION PLAN — SIB-AI-ENABLE-001 v1.0

**Tiga penahan AI dibuka: edit cepat, agent bisa melihat 3D, material bertekstur**

| Field | Nilai |
|---|---|
| Versi / tanggal | 1.0 / 2026-12-22, Asia/Jakarta |
| Penulis | Claude Opus 5.6 (`claude-opus-5-6`), ditugaskan langsung oleh owner |
| Status | **APPROVED FOR IMPLEMENT** oleh arahan Kais 2026-12-22: "tulis rencana dan fasilitasi dulu … fasilitasi dulu itu baru kita buktikan" |
| Delegasi | **NOT SAFE FOR LOWER-CAPABILITY DELEGATION**: WP-A menyentuh aturan "kapan aman melewati pemeriksaan ulang". Dikerjakan penulis sendiri |
| Induk | [SIB-EDITOR-REMAKE-001 v1.3](MASTER_IMPLEMENTATION_PLAN_2026-12-22_SIB-EDITOR-REMAKE-001_v1.3.md) |
| Basis kode | Editor SE-05 `82decb4`, Builder SE-05 `7d15982` |
| Supersedes | — |

Riwayat: v1.0 terbitan pertama.

## Objective and User-Visible Definition of Done

Sebelum pembuktian "Percantik dengan AI" (A/B/C Cibodas) dimulai, agent harus punya tiga hal:

1. **Edit cepat.** Panggilan agent berisi 32 operasi di rumah 48 ruang selesai ≤ 2 detik, dan mengubah satu dinding ≤ 0,25 detik (mesin owner, dari perintah sampai scene siap dipasang).
2. **Bisa melihat.** Agent memanggil `render_view` dan menerima gambar 3D dari sudut yang ia pilih, termasuk potongan dari atas dan pandangan di dalam ruang, tanpa menggerakkan kamera pemilik.
3. **Bisa memberi tekstur.** Agent dan pemilik bisa memberi bata, kayu, genteng, keramik, batu, beton, rumput, dan lainnya, berukuran nyata, tampil di Editor dan di gambar agent, dan tetap ada setelah Simpan dan buka lagi.

## Current-State Findings

Pengukuran sendiri, `tooling/performance/authoring/edit-latency.ts` (client dan worker asli, `structuredClone` sebagai pengganti `postMessage`, tanpa GPU), mesin owner:

| Kasus | Edit | Proyeksi |
|---|---:|---:|
| Rumah 48 ruang (1.680 face): ubah tinggi satu dinding | 666 ms | 151 ms |
| 1 persegi bebas di rumah itu | 722 ms | 127 ms |
| **32 persegi bebas dalam satu panggilan** | **13.427 ms** | 121 ms |
| 32 persegi pada model 517 face tanpa modul | 4.176 ms | 32 ms |

Profil CPU: `deepFreeze`/`freeze` 27%, `validateGraphShape`+`validateFace`+`ordinaryArray` ±31%, `validateTopologyEditableSubset` 29%. Biaya terbesar bukan membuat geometri, melainkan memeriksa ulang geometri yang tidak berubah:

- `packages/bomc-document/src/document.ts`: `transact` memvalidasi, menyalin, dan membekukan **semua** mesh; `canonicalize` membuat objek mesh baru sehingga identitas hilang; `fromGraph` memvalidasi dua kali dan menyalin seluruh graph.
- `arch/model-ops.ts::planModelOps`: tiap operasi dibangun dua kali (preflight dan builder) dan memakai `fromGraph` tambahan sebagai probe. Worker `stageAndCommit` menerapkannya lagi di scratch, lalu lagi di dokumen asli.
- `authoring/model.ts::buildModelEdit`: `validateAuthoringDocument` dua kali per operasi, `structuredClone(graph)`, dan `diff` dengan `JSON.stringify` tiap mesh.
- Balasan worker mengirim seluruh checkpoint **beserta seluruh riwayat Undo** setiap edit, lalu main thread memvalidasi dan membekukan semuanya lagi.

Penglihatan: `AgentHost` berada di main thread dan sudah menjalankan panggilan satu per satu, jadi tempat yang tepat untuk tool yang butuh GPU. Builder `service/brief_reader.py` sudah pernah mengembalikan `ImageContent`. `service/agent_relay.py` membatasi balasan 4 MiB dan mencatat payload ke perekam sesi.

Tekstur: `SolidMaterial` hanya warna dan opasitas dan divalidasi dengan kunci persis; section MATERIALS menolak nilai tekstur. Metadata root (`sibambo-editor-model-v1`) adalah tempat yang sudah dipakai untuk data tambahan Editor (`organization`, `arch`).

## Root Cause / Gap

Setiap lapisan tidak mempercayai lapisan lain dan tidak punya cara mengenali baris yang **sudah** diperiksa dan tidak bisa berubah. Agent hanya punya keluaran teks/denah. Model data tidak punya konsep tekstur.

## Locked Architecture Decisions

**A1 · Percaya karena identitas, bukan karena asumsi.** Baris (mesh, material, definition, instance) yang dibekukan sampai dalam didaftarkan di `WeakSet` milik `@sibambo/bomc-document`. Pemeriksaan boleh dilewati **hanya** bila objek yang sama persis sudah lulus pemeriksaan yang sama. Objek yang tidak terdaftar selalu diperiksa penuh. Tidak ada pemeriksaan yang dihapus atau dilonggarkan.

**A2 · Tidak ada API "trusted" publik.** Tidak ada opsi untuk melewati validasi. `fromGraph`, `transact`, `validateAuthoringDocument`, dan `validateEditableSubset` tetap bertanda tangan sama.

**A3 · Kunci cache memuat semua masukan.** Hasil pemeriksaan editable per mesh bergantung pada dokumen ID, isi mesh, dan material yang dipakai. Cache hit hanya bila ketiganya identik.

**A4 · Balasan worker memakai rujukan.** Di batas `postMessage` saja, baris dan entri journal yang sudah pernah dikirim diganti rujukan bernomor. Client memulihkannya ke objek beku yang sudah ia pegang. Rujukan yang tidak dikenal = balasan rusak = jalur pemulihan yang sudah ada (restart worker + `RESTORE_CHECKPOINT` penuh). Bentuk checkpoint di dalam worker dan client tidak berubah.

**A5 · Renderer gambar terpisah.** `render_view` memakai `WebGLRenderer` sendiri di kanvas lepas, dibuat saat pertama dipakai. Kamera, seleksi, dan gaya tampilan pemilik tidak disentuh dan tidak ikut terpotret. Pencahayaan dan proyeksi scene sama dengan viewport.

**A6 · `render_view` adalah tool baca di halaman**, tidak dikirim ke worker. Tetap boleh saat pemilik menekan Jeda. Gambar JPEG, sisi terpanjang ≤ 1.280 px.

**A7 · Gambar hanya untuk jalur lokal.** Gambar model diteruskan ke agent yang dijalankan owner (mencabut A19 untuk jalur lokal, atas arahan owner di atas). Perekam sesi menyimpan ukuran dan SHA-256, **bukan** isi gambar.

**A8 · Tekstur prosedural bawaan.** Pustaka tekstur digambar oleh kode kita sendiri (deterministik, tanpa berkas pihak ketiga, bisa dipindah ke Rust). Unggah gambar sendiri dan tekstur dari SketchUp tetap di WP-22/WP-25.

**A9 · Tekstur disimpan di metadata root**, kunci baru opsional `textures`. Warna dasar tetap di MATERIALS, sehingga Rooms, Benchmark, dan pembaca lama tetap membuka file dan melihat warna dasarnya. Editor lama menolak mengedit file itu (gagal tertutup), tidak menghapusnya diam-diam.

**A10 · UV dihitung, tidak disimpan.** Proyeksi datar menurut arah face: di dinding, `v` ke atas; di lantai, sumbu dunia; di atap miring, `v` naik mengikuti kemiringan. Memakai posisi lokal dengan orientasi dunia, jadi tekstur tidak bergeser saat objek dipindah.

## Data and Control Flow

Sebelum: operasi → salin+periksa seluruh model ×5 → kirim seluruh riwayat → periksa lagi → bangun scene.
Sesudah: operasi → periksa mesh yang berubah sekali → kirim baris yang baru saja → periksa baris baru → bangun scene.

`render_view`: agent → Builder → relay → `AgentHost` (setelah giliran edit selesai) → proyeksi snapshot terakhir → render lepas → JPEG base64 → relay → `ImageContent` + teks.

Tekstur: `set_material.texture` atau `paint.texture` → metadata `textures` → journal/Undo/Simpan ikut otomatis (bagian dari root instance) → `scene.ts` memasang map + UV.

## Change Surface

| Jenis | Isi |
|---|---|
| Harus berubah | `packages/bomc-document/src/document.ts`, `index.ts`; `apps/editor/src/lib/authoring/{model,geometry,history,scene,protocol,bomc-authoring.worker,bomc-authoring-client}.ts`; `arch/{model-ops,bake,patch,schema}.ts` + dua JSON Schema; `agent/agent-host.ts`; berkas baru `authoring/checkpoint-wire.ts`, `authoring/textures.ts`, `authoring/texture-art.ts`, `agent/render-view.ts`; `+page.svelte` (hanya menyambungkan) ; Builder `service/{addon_tools,agent_relay}.py` dan `service/guide/addon/` |
| Bersyarat | `ModelingPanel.svelte`: satu pilihan tekstur di bagian Paint |
| Tidak boleh berubah | Format section BOMC, `writer.ts`, `reader.ts`, `section-codec.ts`; producer SketchUp; Rooms; Benchmark; kernel boolean; batas 64/128/32; hasil geometri apa pun |

## Implementation Contracts

### C1 · `document.ts`
- `freezeRow(row)`: membekukan sampai dalam, mendaftarkan ke `immutableRows`, mengembalikan objek yang sama. Diekspor bersama `isImmutableRow(row)`.
- `admittedRows` (privat): baris beku yang sudah lulus validasi bentuk dan, untuk mesh, face-nya berurutan.
- `validateGraphShape` dan `validateEditRecord` melewati baris yang ada di `admittedRows`. Setelah baris beku lulus, ia didaftarkan. Baris yang belum beku tidak pernah didaftarkan sebelum dibekukan pemilik dokumen.
- `copyX` mengembalikan objek yang sama bila terdaftar di `immutableRows`; selain itu menyalin seperti sekarang.
- `canonicalize` mempertahankan objek mesh bila face sudah berurutan.
- Rentang mesh (`deriveGraphBounds`) dan daftar string mesh disimpan per objek mesh terdaftar.
- Urutan dan isi error tidak berubah untuk masukan yang salah.

### C2 · `model.ts`, `geometry.ts`, `history.ts`
- `validateAuthoringDocument`: hasil disimpan per graph beku; di dalamnya, `validateEditableSubset` disimpan per mesh beku menurut A3.
- `definitionGraph` memakai kembali tampilan datar mesh yang sama.
- `buildModelEdit` membuat `next` dengan salinan dangkal baris, bukan `structuredClone`. Mesh hasil dibekukan dengan `freezeRow` sebelum diperiksa. `diff` melewati baris yang identik.
- `nextModelSequence` dan `maxSequenceInGraph` menyimpan nilai maksimum per mesh beku.

### C3 · `model-ops.ts`, `bake.ts`, worker
- Hasil preflight dipakai lagi oleh builder bila graph masukannya baris per baris identik dan nomor urutnya sama; bila tidak, dihitung ulang.
- `assertAdmittedNext` memeriksa snapshot beku langsung, tanpa `structuredClone`.
- Semantik `stageAndCommit` (scratch dulu, satu entri Undo, gagal = tidak ada perubahan) tidak berubah.

### C4 · `checkpoint-wire.ts`
- `CheckpointEncoder.encode(message)` di worker dan `CheckpointDecoder.decode(message)` di client; keduanya hanya menyentuh hasil yang memuat checkpoint. Setelah tiap pesan, tabel hanya menyimpan objek yang ada di pesan itu. Pesan tanpa rujukan diterima apa adanya.

### C5 · `render_view`
Argumen (kunci persis; satuan meter, +Z ke atas):

| Argumen | Nilai |
|---|---|
| `view` | `iso` (bawaan), `front`, `back`, `left`, `right`, `top`, `eye` |
| `position`, `target` | wajib untuk `eye`, dilarang untuk lainnya |
| `focus` | opsional `{min,max}`; bawaan seluruh model |
| `cutHeight` | opsional; bagian di atas ketinggian itu tidak digambar |
| `width`, `height` | 256–1.280; bawaan 1.024 × 768 |
| `edges` | bawaan `true` |

`front` = kamera di sisi −Y melihat ke +Y. Hasil: `{revision, view, camera, width, height, mimeType:'image/jpeg', bytes, image}`. Model kosong → `INVALID_REQUEST` dengan penjelasan. WebGL tidak ada → `EDITOR_RENDER_FAILED`, tanpa `committed`.

### C6 · Tekstur
- Kunci material: `texture?: { key, size?: [lebar, tinggi] meter, rotation?: derajat }`. `key` dari pustaka; `size` 0,05–20; `rotation` 0–359.
- `rgba` menjadi warna campuran di atas tekstur. Bila `texture` dipakai tanpa ingin mengubah warnanya, agent memakai putih; panduan menyebutkannya.
- Metadata: `textures: { version: 1, items: [{ materialId, key, size, rotation }] }`, urut menurut `materialId`, tanpa duplikat, `materialId` harus ada di dokumen. Kunci ini dihapus bila kosong, sehingga dokumen tanpa tekstur tetap identik byte demi byte.
- Menghapus material menghapus entrinya. Undo mengembalikannya.
- Peta gambar 512 × 512 per kunci, dibuat sekali, dipakai bersama, tidak ikut di-`dispose` oleh proyeksi.

### C7 · Builder
Tool ke-12 `render_view`: `ImageContent` + ringkasan teks. `structured_content` tidak memuat isi gambar. Relay menghapus isi gambar sebelum mencatat. Panduan baru `seeing.md` dan `materials.md`; `INSTRUCTIONS_ADDON` menyuruh agent melihat hasilnya setelah perubahan besar.

## Invariants

- J1. Semua tes lama lulus tanpa melemahkan satu pun pernyataan tentang isi model atau error.
- J2. Mesh yang rusak tetap ditolak walau mesh sebelumnya dengan ID sama pernah lulus.
- J3. Objek yang belum beku tidak pernah dipercaya dari cache.
- J4. Setelah worker crash di tengah sesi, checkpoint pulih sama persis.
- J5. `render_view` tidak mengubah revisi, kamera, seleksi, atau riwayat.
- J6. Dokumen tanpa tekstur menghasilkan byte BOMC yang sama seperti sebelum perubahan ini.
- J7. Isi gambar tidak pernah masuk rekaman sesi.

## Edge Cases and Failure Semantics

| Kasus | Perilaku |
|---|---|
| Pemanggil mengubah objek setelah `transact` | Objek yang belum dibekukan disalin; dokumen aman |
| Rujukan tak dikenal di client | Pemulihan worker yang sudah ada |
| `render_view` saat edit berjalan | Menunggu giliran, lalu menggambar revisi terbaru |
| Tekstur tak dikenal di file | Dokumen dibuka baca-saja dengan alasan; tidak dibuang |
| Material dengan tekstur dan opasitas < 1 | Keduanya berlaku |

## Work Packages

Urut: **WP-A kecepatan** (C1–C4) → **WP-B mata** (C5, C7) → **WP-C tekstur** (C6, C7). Satu PR Editor per WP yang bertumpuk, satu PR Builder. Repo: `sibambo-editor`, `sibambo-bomc-builder`. Risiko: WP-A tinggi, B dan C sedang.

## Test and Verification Contract

| Jenis | Tes |
|---|---|
| UNIT | J2/J3: mesh beku yang lulus, lalu salinan rusak ber-ID sama → ditolak; mutasi objek asal tidak masuk dokumen |
| UNIT | Encoder/decoder: 50 edit acak + undo + redo menghasilkan checkpoint yang sama; balasan tidak membesar bersama riwayat |
| UNIT | Tekstur: tambah, ganti, hapus, Undo, Simpan→buka, kunci salah, J6 |
| INTEGRATION | Relay Builder: balasan gambar menjadi `ImageContent`, rekaman tanpa isi gambar, 12 tool |
| BROWSER | `render_view` di Chromium: gambar tidak kosong, sudut berbeda menghasilkan gambar berbeda, kamera pemilik tetap |
| PERFORMANCE | `edit-latency.ts` sebelum dan sesudah |

Fixture sintetis tidak membuktikan rumah nyata terlihat bagus; itu gerbang manual.

## Expected Final Diff

Editor: berkas di Change Surface saja; tidak ada perubahan di `section-codec.ts`, `reader.ts`, `writer.ts`. Tanda scope melebar: batas dinaikkan, geometri golden berubah, atau tes lama dilonggarkan.

## Checkpoints

- **CP-A:** semua tes lama + J2–J4 lulus; angka sesudah dilaporkan, termasuk bila target gagal.
- **CP-B:** gambar nyata dari browser diperiksa mata oleh pelaksana; J5, J7.
- **CP-C:** gambar bertekstur diperiksa; J6; file lama terbuka.

## Stop Conditions

Berhenti dan laporkan bila: golden geometri berubah; tes keamanan add-on harus dilonggarkan; pembaca Rooms/Benchmark tidak bisa membuka file bertekstur; atau target kecepatan butuh menghapus pemeriksaan.

## Manual Gates

Pemilik: Kais. (1) Agent sungguhan memanggil `render_view` dan memperbaiki hasilnya. (2) Tekstur terlihat pantas. (3) Uji A/B/C Cibodas, setelah ketiganya masuk.

## Executor Completion Report Requirements

Berkas berubah, penyimpangan, tes dan hasil, angka sebelum/sesudah, klaim yang belum terbukti, perbandingan dengan Expected Final Diff, commit dan PR, User Test Card.
