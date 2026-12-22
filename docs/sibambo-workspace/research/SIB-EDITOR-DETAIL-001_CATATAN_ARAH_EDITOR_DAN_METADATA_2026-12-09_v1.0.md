# Catatan Arah — Editor Sedetail Mungkin dan Metadata Bangunan Lengkap

| Item | Nilai |
| --- | --- |
| ID | SIB-EDITOR-DETAIL-001 (usulan ID topik baru) |
| Versi | v1.0 |
| Tanggal | 2026-12-09 (Asia/Jakarta) |
| Penulis | Claude Opus 5.5 (`claude-opus-5-5`), mencatat arahan owner |
| Status | **CATATAN ARAH** — bukan MASTER IMPLEMENTATION PLAN. Belum ada keputusan desain yang dibekukan dan belum ada kode. |
| Riset lanjutan | [Riset fondasi data](SIB-EDITOR-DETAIL-001_RISET_FONDASI_DATA_2026-12-09_v1.0.md) menjawab Q1–Q6 |
| Terkait | [SIB-EXP-ONBOARD-001 tahap 1](SIB-EXP-ONBOARD-001_WP0_TAHAP1_PROFIL_PENGHUNI_RESEARCH_2026-12-09_v1.0.md), [tahap 2](SIB-EXP-ONBOARD-001_WP0_TAHAP2_LOKASI_TAPAK_RESEARCH_2026-12-09_v1.0.md), plan SIB-MCP-MODELING-001 v2.x |

---

## 1. Arahan owner (2026-12-09)

> Bersamaan dengan onboarding EXP, Editor harus dikembangkan sedetail mungkin. Agent belum diberi opsi edit lewat MCP sampai level paling detail. Proyek ini berjalan dengan terus menambah fitur Editor. Metadata harus lengkap: dinding terbuat dari apa, plafon, kaca jendela, kusen, dan semua yang masuk ranah sipil juga harus detail.

Artinya:
1. **Onboarding dan Editor berjalan bersamaan.** Onboarding menghasilkan kebutuhan; Editor dan MCP harus mampu mewujudkan dan mengubahnya sampai detail.
2. **Agent harus bisa mengedit sampai level komponen**, bukan cuma bentuk dinding dan lubang: lapisan dinding, jenis kaca, profil kusen, rangka plafon, elemen struktur.
3. **Setiap elemen membawa spesifikasi bangunan**, bukan cuma warna.

---

## 2. Kondisi sekarang (dicek dari repo, 2026-12-09)

Repo `sibambo-editor` dan `sibambo-bomc-builder` di branch `work/se-05/full-sync-20261113`.

| Aspek | Kondisi sekarang | Bukti |
| --- | --- | --- |
| Jenis elemen arsitektur | Hanya **4**: `wall`, `slab`, `opening`, `space` | `sibambo-editor/apps/editor/src/lib/arch/schema.ts` (`ArchElement.kind`) |
| Material | Hanya **warna RGBA + opacity** per modul. Bawaan: `sib-default`, `sib-frame`, `sib-glass`, `sib-door` | `schema.ts` (`ArchModule.materials`, `BUILT_IN_MATERIAL_IDS`); guide `service/guide/addon/editing.md` |
| Bukaan | `openingType` door/window/void, lebar, tinggi, tinggi ambang; kusen dan kaca dibuat otomatis tanpa spesifikasi | `service/guide/addon/openings.md` |
| Atap, plafon, tangga | Tidak ada jenis elemen sendiri; atap dibuat sebagai `slab` | guide `slabs.md` (contoh `roof` sebagai slab) |
| Struktur (pondasi, sloof, kolom, balok, ring balk) | **Tidak ada** | — |
| Batas ukuran modul | JSON kanonik modul maks. **64 KiB** | `MAX_MODULE_CANONICAL_BYTES` di `schema.ts` |
| Tool MCP agent | 10 tool: `describe_scene`, `describe_element`, `query_region`, `measure`, `check_model`, `get_floor_plan`, `edit_model`, `model_ops`, `undo`, `read_guide` | `sibambo-bomc-builder/service/addon_tools.py` |
| Elemen tak dikenal | Ditolak (fail closed), tidak disimpan diam-diam | `EDITOR-AUTHORING-AUDIT.md` |
| **Pintu di 3D** | Daun pintu **dibangun terbuka 90°**, tegak lurus dinding, supaya cocok dengan simbol denah. Daunnya kotak sederhana (tebal ≤ 35 mm), tanpa panel, handle, atau engsel | `sibambo-editor/apps/editor/src/lib/arch/elements.ts:223-229` (`leaf` = `box(...)` sepanjang sumbu tegak lurus dinding) |
| Simbol pintu di denah | Dibuat **terpisah** di 2D: garis daun + busur 90° | `sibambo-editor/apps/editor/src/lib/arch/plan.ts:286-296` (`door-leaf`) |

Kesimpulan: **fondasi geometri dan alur edit lewat MCP sudah ada, tapi model datanya belum punya tempat untuk spesifikasi bangunan.** Menambah "detail" bukan sekadar menambah tool; skema elemen dan cara menyimpannya harus diperluas dulu.

---

## 3. Bentuk detail yang dituju (usulan, belum dibekukan)

### 3.1 Tiga lapis data

| Lapis | Isi | Contoh |
| --- | --- | --- |
| **Katalog material** | Bahan dasar dengan sifat fisik dan tampilan | Bata merah, bata ringan (hebel), batako, plester 1:4, acian, cat tembok, keramik 40×40, gypsum 9 mm, kaca float 5 mm, aluminium, kayu kamper, beton fc' 20 MPa, besi D13 |
| **Tipe rakitan (assembly type)** | Susunan lapisan atau komponen yang bisa dipakai ulang | "Dinding bata merah ½ bata, plester + aci + cat dua sisi, tebal 15 cm"; "Plafon gypsum rangka hollow, tinggi 3,0 m"; "Jendela casement kusen aluminium 4″, kaca 5 mm bening" |
| **Elemen** | Geometri + rujukan ke tipe + pengecualian per elemen | `wall/shell-utara` memakai tipe `DB-15`, sisi luar dicat warna lain |

Alasan memakai rujukan ke tipe, bukan menyalin spesifikasi ke setiap elemen:
- Batas 64 KiB per modul akan cepat penuh kalau setiap dinding membawa daftar lapisannya sendiri.
- Mengganti satu tipe ("semua dinding luar jadi hebel") cukup satu edit, dan agent bisa melakukannya dengan aman.
- Pola ini sama dengan BIM: IFC memakai `IfcMaterialLayerSet` untuk dinding berlapis dan property set seperti `Pset_WallCommon` (eksternal/tidak, menahan beban/tidak). Mengikuti pola ini memudahkan ekspor ke IFC nanti.

### 3.1a Model 3D profesional, bukan model denah (arahan owner 2026-12-09)

Model 3D harus menjadi **model 3D profesional yang detail**, bukan turunan kebutuhan gambar denah.

- **Pintu di 3D tertutup secara default**, rata di bidang dinding. Posisi terbuka 90° sekarang hanya ada karena kebutuhan denah, dan itu tidak diperlukan lagi.
- **Simbol denah tetap ada**, tapi hanya di 2D: garis daun dan busur bukaan tetap digambar oleh `plan.ts` dari atribut `swing`. Denah tidak boleh bergantung pada posisi daun di 3D.
- Bila perlu, tambahkan atribut opsional `openAngle` (derajat, default 0 = tertutup) untuk presentasi, tanpa mengubah simbol denah.
- Daun pintu dan jendela menjadi komponen yang detail: panel, handle, engsel, kusen dengan profil, kaca dengan tebal nyata.
- Prinsip yang sama berlaku untuk semua elemen: kalau suatu bentuk 3D dibuat hanya demi denah, bentuk itu dipindah ke lapisan 2D.

Catatan uji: perubahan ini menggeser geometri `leaf`, jadi golden geometri dan tes Editor untuk pintu harus diperbarui secara sengaja dan tercatat, bukan dilonggarkan.

### 3.2 Cakupan elemen yang dibutuhkan (urutan usulan)

| Kelompok | Elemen dan atribut detail |
| --- | --- |
| Dinding | Tipe lapisan (struktur, plester, acian, finishing per sisi), tebal per lapis yang jumlahnya = tebal dinding, eksternal/internal, menahan beban/tidak |
| Bukaan | **Kusen**: bahan, profil (mis. 4″ / 3″), warna. **Daun**: jenis buka (casement, sliding, jungkit, mati, swing, lipat), jumlah daun, arah buka. **Kaca**: jenis (bening, riben, es, tempered, laminated), tebal mm. Untuk pintu: bahan daun (kayu solid, HMR, PVC, baja), kunci/engsel sebagai atribut |
| Lantai | Pelat struktur (beton, tebal), lapisan penutup (keramik/granit/parket + ukuran), screed |
| Plafon | **Elemen baru**: tinggi, rangka (hollow galvalum, kayu), penutup (gypsum, GRC, PVC, kalsiboard), bentuk (datar, drop ceiling, list) |
| Atap | **Elemen baru**: bentuk (pelana, perisai, datar), kemiringan, rangka (baja ringan, kayu), penutup (genteng metal, beton, tanah liat, spandek), talang, lisplang |
| Struktur | **Elemen baru**: pondasi (batu kali, footplat, strauss pile), sloof, kolom praktis, kolom struktur, ring balk, balok, pelat lantai atas. Atribut: dimensi, mutu beton, tulangan pokok/sengkang |
| Tangga | Lebar, tanjakan, injakan, bordes, bahan, railing |
| Ruang | Fungsi, finishing lantai/dinding/plafon per ruang (mengisi suasana per ruang dari onboarding tahap 3) |

Rujukan teknis yang relevan untuk ranah sipil: SNI 2847 (beton struktural), SNI 1726:2019 (ketahanan gempa, parameter Ss/S1 per lokasi dari Desain Spektra Indonesia), SNI 1727 (beban). Angka dari standar ini **tidak boleh dikarang**; kalau dipakai sebagai aturan, harus dibaca dari teks resminya dulu.

### 3.3 Yang harus bisa dilakukan agent lewat MCP

1. **Membaca** spesifikasi lengkap elemen dan tipenya (`describe_element` diperluas).
2. **Mengelola katalog dan tipe**: buat, ubah, hapus tipe rakitan; validasi jumlah tebal lapisan.
3. **Mengedit sampai komponen**: ganti kaca satu jendela, ganti profil kusen semua jendela lantai 1, ubah rangka plafon satu ruang.
4. **Edit massal yang aman**: "semua dinding eksternal pakai tipe X", dengan pratinjau jumlah elemen yang terkena dan satu undo.
5. **Memeriksa** konsistensi (`check_model` diperluas): kaca tanpa tebal, kolom tanpa mutu beton, tebal lapisan ≠ tebal dinding, plafon di atas tinggi dinding.
6. **Melihat ringkasan**: daftar material dan volume per tipe sebagai dasar perkiraan kebutuhan bahan (RAB/BoQ) di tahap berikutnya.

Semua tetap mengikuti aturan yang sudah berlaku: pengujian perilaku LLM dilakukan owner sendiri; implementor hanya menjalankan tes otomatis.

---

## 4. Pertanyaan yang harus dijawab di PLAN (bukti dulu, jangan ditebak)

| # | Pertanyaan | Kenapa penting |
| --- | --- | --- |
| Q1 | Di mana spesifikasi disimpan di dalam BOMC: apakah ArchModule v2 sudah tersimpan di file BOMC, dan apakah ada section metadata yang bisa diperluas tanpa merusak pembaca lama (Rooms, Benchmark, E4 viewer)? | Menentukan apakah perlu versi format baru |
| Q2 | Apakah katalog dan tipe disimpan per dokumen (dibagi antarmodul) atau per modul? | Batas 64 KiB per modul |
| Q3 | Apakah ArchModule naik ke v3 dengan migrasi otomatis dari v2? | Kompatibilitas dokumen yang sudah ada |
| Q4 | Seberapa detail geometri komponen: kusen dan kaca sebagai geometri nyata dengan profil, atau tetap kotak sederhana + atribut? | Beban render dan ukuran file |
| Q5 | Katalog material awal: siapa yang menyusun dan memvalidasi isi (arsitek/insinyur mitra)? | Data sipil tidak boleh dikarang |
| Q6 | Batas tanggung jawab: Sibambo memberi **spesifikasi dan perkiraan**, bukan perhitungan struktur yang sah. Perlu label yang jelas di UI dan di jawaban agent | Risiko hukum dan keselamatan |

---

## 5. Hubungan dengan onboarding EXP

| Keluaran onboarding | Dipakai Editor untuk |
| --- | --- |
| `occupant-profile-v1` (tahap 1): `coolingPreference`, `openingPreference`, `privacyGradient` | Jenis dan ukuran bukaan, jenis kaca (riben untuk sisi privat/barat) |
| `site-context-v1` (tahap 2): sisi terpanas, risiko banjir/gempa | Peneduh dan kaca sisi barat; peninggian lantai; tipe struktur |
| Program ruang (tahap 3) + suasana per ruang | Finishing lantai/dinding/plafon per ruang |

---

## 6. Langkah berikutnya yang diusulkan

1. Owner menyetujui catatan arah ini sebagai topik baru **SIB-EDITOR-DETAIL-001** di samping SIB-EXP-ONBOARD-001.
2. PLAN pertama dibatasi pada **fondasi data**: jawab Q1–Q3 dengan inspeksi repo, lalu bekukan skema katalog + tipe + elemen untuk dinding, bukaan, dan plafon. Pintu 3D tertutup secara default (§3.1a) masuk PLAN pertama ini karena kecil dan jelas. Struktur, atap, dan tangga menyusul di PLAN berikutnya.
3. Track ini ditambahkan ke Notion (WP Tracker dan Sprint Ledger) setelah PLAN-nya ada.

## Riwayat revisi

| Versi | Tanggal | Perubahan |
| --- | --- | --- |
| v1.0 | 2026-12-09 | Catatan arah pertama dari arahan owner, termasuk arahan pintu 3D tertutup / model 3D profesional (§3.1a). |
