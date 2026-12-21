# Riset · Fondasi Data Editor Detail (spesifikasi bangunan + model 3D profesional)

| Item | Nilai |
| --- | --- |
| ID | SIB-EDITOR-DETAIL-001 · riset fondasi |
| Versi | v1.0 |
| Tanggal | 2026-12-09 (Asia/Jakarta) |
| Penulis | Claude Opus 5.5 (`claude-opus-5-5`) |
| Status | **DRAFT riset** — masukan untuk MASTER IMPLEMENTATION PLAN pertama track ini. Belum ada kode. |
| Dasar | [Catatan arah Editor detail](SIB-EDITOR-DETAIL-001_CATATAN_ARAH_EDITOR_DAN_METADATA_2026-12-09_v1.0.md) |
| Repo yang diinspeksi | `sibambo-editor` @ `7de8e5c` dan `sibambo-bomc-builder`, keduanya branch `work/se-05/full-sync-20261113` |

---

## 1. Ringkasan

1. **Spesifikasi bisa disimpan tanpa mengubah format biner BOMC.** Semua data arsitektur sudah disimpan sebagai JSON di **label root instance** dokumen BOMC (kunci `arch`, skema `sibambo-arch-v2`). Spesifikasi bangunan bisa masuk ke metadata yang sama (naik ke v3).
2. **Batas ukuran menentukan desain.** Metadata `arch` maks. **512 KiB** untuk seluruh dokumen, maks. **64 modul**, satu modul maks. **64 KiB**. Karena itu katalog material dan tipe rakitan harus disimpan **sekali per dokumen**, elemen hanya merujuk ID tipe.
3. **Batas geometri lebih berat lagi untuk detail 3D.** Hasil bake satu modul dibatasi **20.000 segitiga, 8.192 titik, 4.096 face**; dokumen maks. **512 material**. Pintu berpanel, handle, engsel, dan profil kusen nyata akan cepat menyentuh batas ini. Perlu strategi LOD per komponen dan benchmark sebelum batas dinaikkan.
4. **Pola data mengikuti IFC**: lapisan (`IfcMaterialLayerSet`) untuk dinding, pelat, plafon; profil (`IfcMaterialProfileSet`) untuk kolom, balok, kusen; konstituen (`IfcMaterialConstituentSet`) untuk jendela/pintu (kusen, kaca, daun). Ini memudahkan ekspor IFC nanti.
5. **Target detail: setara LOD 300** (ukuran, bentuk, lokasi, orientasi spesifik + atribut), lalu LOD 350 (hubungan antar-sistem, misalnya kolom-balok-dinding). LOD 400 (fabrikasi) di luar cakupan.
6. **Angka sipil awal ditemukan, tapi sebagian besar dari sumber sekunder.** Contoh yang cukup kuat: kolom praktis 15×15 cm dengan tulangan utama minimal Ø10 (Buku Saku PUPR mengutip Permen PUPR 05/2016). Mutu beton untuk rumah 1 lantai **tidak ditemukan** di sumber resmi; wajib dibaca dari Buku Saku PUPR 2024 sebelum dipakai. Setiap angka katalog wajib membawa `source` dan `confidence`.
7. **Pintu tertutup di 3D bisa dikerjakan terpisah dari simbol denah**: daun 3D dibangun di `elements.ts`, simbol busur di `plan.ts`.

---

## 2. Jawaban pertanyaan Q1–Q6 dari catatan arah

### Q1 · Di mana spesifikasi disimpan dalam BOMC?

Alur sekarang (dari kode):

1. `apps/editor/src/lib/authoring/model.ts` · `modelMetadata(graph)`: metadata authoring dibaca dari **`label` root instance** lalu `JSON.parse`. Kunci yang diizinkan persis: `schema`, `guides`, `looseEdges`, opsional `organization`, opsional `arch`. Kunci lain ditolak.
2. `apps/editor/src/lib/arch/metadata.ts` · `validateArchMetadata`: `arch` harus persis `{schema:"sibambo-arch-v2", modules:[...]}`; tiap entri persis `{instanceId, module, bakedMeshSha256}`. `MAX_ARCH_MODULES = 64`, `MAX_ARCH_BYTES = 512 KiB`.
3. `apps/editor/src/lib/arch/schema.ts` · `validateArchModule`: AJV (`arch-module-v2.schema.json`) + cek semantik; `MAX_MODULE_CANONICAL_BYTES = 64 KiB`; material = `{materialId, rgba, opacity}`.
4. `apps/editor/src/lib/arch/bake.ts`: modul dievaluasi lalu di-*bake* menjadi geometri BOMC biasa (definisi + mesh + instance), dengan `bakedMeshSha256` sebagai pengikat.
5. `packages/bomc-document/src/binary.ts`: web-core hanya menerima section `{1,2,3,5,6,7,8,9,11,12,13,14,17,20,241}`; section tak dikenal ditolak.

**Kesimpulan:** spesifikasi bangunan **tidak butuh section biner baru**. Ia masuk ke JSON `arch` (versi baru) di label root. Pembaca lain (Rooms, Benchmark, viewer E4) membaca geometri hasil bake; label root bagi mereka hanya string. **Belum dibuktikan** bahwa semua pembaca lama mengabaikan label besar tanpa error → tugas bukti di PLAN (uji baca file dengan label v3 di setiap konsumen).

### Q2 · Katalog per dokumen atau per modul?

**Per dokumen.** Alasannya batas 64 KiB per modul dan supaya "ganti semua dinding luar ke hebel" cukup satu edit. Usulan bentuk `arch` v3:

```json
{
  "schema": "sibambo-arch-v3",
  "library": {
    "materials": [{"materialId": "bata-merah", "category": "masonry", "rgba": [178, 84, 60, 255], "opacity": 1,
                   "source": "katalog awal", "confidence": "usulan"}],
    "assemblies": [{"typeId": "DB-15", "kind": "wall-layers", "name": "Dinding ½ bata plester aci cat",
                    "layers": [{"materialId": "cat-tembok", "thicknessM": 0.001}, {"materialId": "plester", "thicknessM": 0.015},
                               {"materialId": "bata-merah", "thicknessM": 0.11}, {"materialId": "plester", "thicknessM": 0.015},
                               {"materialId": "cat-tembok", "thicknessM": 0.001}],
                    "properties": {"isExternal": true, "loadBearing": false}}]
  },
  "modules": [{"instanceId": "…", "module": {"schemaVersion": "3.0.0", "elements": [{"elementId": "shell", "kind": "wall", "typeId": "DB-15"}]}, "bakedMeshSha256": "…"}]
}
```

Angka tebal di contoh hanya ilustrasi bentuk; tebal finishing harus dari katalog yang divalidasi.

Konsekuensi yang harus dikunci di PLAN: anggaran byte `library` (usulan: maks. 128 KiB dari 512 KiB), aturan "tipe yang masih dirujuk tidak boleh dihapus", dan bahwa elemen boleh punya `overrides` kecil (mis. warna cat satu sisi) tanpa menyalin tipe.

### Q3 · Migrasi v2 → v3

- Validator sekarang **exact-keys dan fail closed**. Build Editor lama yang membuka dokumen v3 akan **menolak** metadata. Ini perilaku yang benar (tidak diam-diam membuang data), tapi harus diumumkan: dokumen v3 butuh Editor baru.
- Editor baru membaca v2 dan **memigrasi saat simpan berikutnya**: material RGBA lama → `library.materials` dengan `category: "legacy-color"`; elemen tanpa `typeId` tetap sah (tipe opsional) supaya dokumen lama tidak rusak.
- Geometri hasil bake v2 tidak berubah karena migrasi saja; perubahan geometri hanya terjadi bila elemen diberi tipe yang tebalnya berbeda.

### Q4 · Seberapa detail geometri komponen

| Komponen | Usulan LOD geometri | Alasan |
| --- | --- | --- |
| Dinding | Satu solid per dinding (seperti sekarang); lapisan **sebagai data**, bukan solid terpisah | Lapisan tipis (1–15 mm) sebagai solid menggandakan segitiga tanpa manfaat visual dari luar |
| Kusen | Profil persegi panjang sesuai ukuran profil (mis. 4″ × 1¾″) | Ukuran nyata terlihat; tetap ringan |
| Kaca | Satu panel setebal nyata (mis. 5 mm) | Sekarang dibatasi `min(0.008, t/3)` |
| Daun pintu | Panel datar + **handle sederhana** (kotak/silinder rendah poligon) | Handle membuat model "profesional" tanpa ledakan segitiga |
| Engsel, kunci, karet | **Data saja**, tidak digambar | Batas 20.000 segitiga per modul |
| Plafon | Pelat tipis di tinggi plafon + list sederhana | |
| Struktur | Kolom/balok/sloof sebagai prisma; tulangan **data saja** | Tulangan 3D di luar cakupan (LOD 400) |

Tugas bukti: benchmark modul rumah 3 KT dengan semua komponen di atas terhadap batas 20.000 segitiga dan 512 material. Kalau lewat batas → PLAN memutuskan: naikkan batas dengan bukti performa, atau pecah modul per lantai/zona. **Batas tidak boleh dinaikkan tanpa benchmark.**

### Q5 · Siapa menyusun katalog awal

Katalog awal disusun dari sumber publik (§4) dengan label `confidence: "usulan"`, lalu divalidasi arsitek/insinyur mitra sebelum label berubah menjadi `"tervalidasi"`. Agent dan UI wajib menampilkan label ini.

### Q6 · Batas tanggung jawab

UI dan jawaban agent memuat kalimat tetap: "Spesifikasi dan ukuran struktur di Sibambo adalah **usulan awal**, bukan hasil perhitungan struktur. Konsultasikan dengan insinyur sipil sebelum membangun." Agent tidak boleh menyebut suatu dimensi "aman" atau "sesuai SNI" kecuali katalog menandainya tervalidasi dengan sumber.

---

## 3. Pemetaan ke IFC dan LOD

| Elemen Sibambo | Pola IFC | Atribut kunci |
| --- | --- | --- |
| Dinding, pelat lantai, plafon, atap datar | `IfcMaterialLayerSet` (lapisan berurutan, tebal total diturunkan) | Lapisan + tebal; `isExternal`, `loadBearing` (setara `Pset_WallCommon`) |
| Kolom, balok, sloof, ring balk, kusen | `IfcMaterialProfileSet` (elemen prismatik dari profil) | Profil (b × h), material, mutu beton, tulangan (data) |
| Jendela, pintu | `IfcMaterialConstituentSet` (bagian dengan kata kunci tanpa bentuk sendiri) | Bagian: `frame`, `glazing`, `panel`, `hardware` |
| Ruang | `IfcSpace` | Fungsi, finishing lantai/dinding/plafon |

Material dikaitkan ke elemen atau ke **tipe elemen** (`IfcElementType`), sama dengan usulan "tipe rakitan" di Sibambo.

LOD (BIMForum): **LOD 300** = elemen digambar sebagai sistem/objek spesifik dengan jumlah, ukuran, bentuk, lokasi, dan orientasi + informasi non-grafis; **LOD 350** = ditambah antarmuka dengan sistem lain. Target track ini: LOD 300 dulu untuk semua elemen, LOD 350 untuk struktur.

Ekspor IFC **bukan** bagian PLAN pertama; pemetaan ini hanya menjaga agar skema tidak menutup jalan ke sana.

---

## 4. Katalog awal Indonesia (bahan riset, belum tervalidasi)

| Item | Nilai yang ditemukan | Sumber | Keyakinan |
| --- | --- | --- | --- |
| Dinding ½ bata | Tebal pasangan ±15 cm (penyekat, dengan kolom dan balok pengikat); 1 bata ±30 cm untuk penahan beban | Modul kuliah Univ. Jayabaya | Sedang |
| Plester | 1,5–3 cm untuk pasangan bata | Archify / produsen mortar | Sedang |
| Acian | Tipis; angka berbeda antar-produsen | Sika, produsen | Rendah |
| Bata ringan (AAC/hebel) | Memakai perekat tipis (thin-bed), berbeda dengan bata merah (adukan tebal) | Mowilex, Detik | Sedang (tebal standar belum ditemukan) |
| Kolom praktis | 15 × 15 cm; tulangan utama min. Ø10; tidak boleh mengikuti lebar bata | Buku Saku Prinsip Membangun RLH (PUPR), mengutip Permen PUPR 05/PRT/M/2016 | **Tinggi** (sumber resmi) |
| Begel sloof/kolom/ring | Ujung ditekuk min. 5 cm, sudut 135° | Lampiran Perbup Fakfak (mengutip ketentuan serupa) | Sedang |
| Sloof, ring balk | 15 × 20 cm, 4D10, sengkang Ø6-80 (contoh rumah tahan gempa) | Tugas akhir | Rendah (bukan standar) |
| Ring balk umum | 15×20 hingga 20×30 cm; lebih besar di daerah rawan gempa | Archify | Rendah |
| Mutu beton rumah 1 lantai | **Tidak ditemukan** | — | Wajib baca Buku Saku Petunjuk Konstruksi Bangunan Sederhana 2024 (PUPR) |
| Kusen aluminium 4″, kaca 5 mm | **Tidak ditemukan** sebagai standar | — | Ambil dari katalog pabrikan |

Kaitan dengan tahap 2 onboarding: bila risiko gempa (ThinkHazard/InaRISK) tinggi, agent menandai struktur untuk ditinjau dan menyarankan dimensi ring balk yang lebih besar **sebagai saran**, bukan angka hitungan.

---

## 5. Permukaan MCP yang dibutuhkan (usulan untuk PLAN)

Tool yang ada sekarang: `describe_scene`, `describe_element`, `query_region`, `measure`, `check_model`, `get_floor_plan`, `edit_model`, `model_ops`, `undo`, `read_guide` (`sibambo-bomc-builder/service/addon_tools.py`).

Usulan **memperluas tool yang ada**, bukan menambah banyak tool baru (supaya agent-agnostic dan daftar tool tetap pendek):

| Kebutuhan | Usulan |
| --- | --- |
| Kelola katalog dan tipe | Operasi baru di `edit_model`: `set_library_material`, `set_assembly_type`, `remove_assembly_type` (ditolak bila masih dirujuk) |
| Pasang tipe ke elemen | `update` elemen dengan `typeId` + `overrides` |
| Edit massal | Operasi `apply_type` dengan filter (kind, `isExternal`, lantai, modul) + mode `dryRun` yang mengembalikan daftar elemen terdampak; satu entri undo |
| Komponen bukaan | Atribut bukaan baru: `frame` (material, profil), `glazing` (jenis, tebal), `leaf` (jenis buka, jumlah daun, bahan), `hardware` (data) |
| Elemen baru | `kind`: `ceiling`, `roof`, `column`, `beam`, `footing`, `stair` (bertahap, lihat §6) |
| Baca | `describe_element` menampilkan tipe, lapisan, sumber dan keyakinan angka |
| Periksa | `check_model` aturan baru: tebal lapisan ≠ tebal dinding, kaca tanpa tebal, kolom tanpa mutu, plafon di atas dinding, tipe tak tervalidasi dipakai |
| Ringkasan bahan | `describe_scene` mode `materials`: luas/volume per tipe (dasar RAB nanti) |

Semua tetap mengikuti aturan proyek: implementor hanya tes otomatis; uji perilaku LLM oleh owner.

---

## 6. Urutan yang disarankan untuk PLAN

| Tahap | Isi | Kenapa urutan ini |
| --- | --- | --- |
| E-1 | Pintu 3D tertutup default + `openAngle` opsional; simbol denah tetap | Kecil, jelas, langsung terlihat; tidak butuh skema baru |
| E-2 | `arch` v3: `library` (material + tipe), migrasi v2, uji baca konsumen lama | Fondasi semua detail lain |
| E-3 | Dinding berlapis + bukaan berkomponen (kusen, kaca, daun) + tool MCP terkait | Paling sering diedit, paling terlihat |
| E-4 | Plafon dan finishing per ruang | Menyambung suasana per ruang dari onboarding tahap 3 |
| E-5 | Struktur (kolom, balok, sloof, ring balk, pondasi) sebagai prisma + data tulangan | Butuh katalog tervalidasi |
| E-6 | Atap dan tangga | Geometri paling kompleks |

Setiap tahap punya benchmark batas geometri (§2 Q4) sebagai gate.

---

## 7. Yang belum terbukti

| Klaim | Status | Cara membuktikan |
| --- | --- | --- |
| Konsumen lama (Rooms, Benchmark, viewer E4) mengabaikan label root v3 yang besar | **NOT_RUN** | Uji baca otomatis per konsumen dengan file sintetis |
| Rumah detail muat di batas 20.000 segitiga per modul | **NOT_RUN** | Benchmark modul sintetis |
| Ada batas panjang string label di writer BOMC | **Belum dicek** | Inspeksi `section-codec.ts` dan uji tulis label 512 KiB |
| Angka katalog sesuai praktik lapangan | **Usulan** | Validasi arsitek/insinyur mitra |

---

## 8. Sumber

Repo (inspeksi langsung):
- `sibambo-editor/apps/editor/src/lib/arch/schema.ts`, `metadata.ts`, `bake.ts`, `elements.ts`, `plan.ts`, `schemas/arch-module-v2.schema.json`
- `sibambo-editor/apps/editor/src/lib/authoring/model.ts` (`modelMetadata`)
- `sibambo-editor/packages/bomc-document/src/binary.ts` (`WEB_SECTION_TYPES`)
- `sibambo-bomc-builder/service/addon_tools.py`, `service/guide/addon/*.md`, `docs/EDITOR-AUTHORING-AUDIT.md`

Eksternal:
- IFC: [IfcMaterialLayerSet (IFC 4.3)](https://ifc43-docs.standards.buildingsmart.org/IFC/RELEASE/IFC4x3/HTML/lexical/IfcMaterialLayerSet.htm), [IfcMaterialProfileSet](https://ifc43-docs.standards.buildingsmart.org/IFC/RELEASE/IFC4x3/HTML/lexical/IfcMaterialProfileSet.htm), [IfcMaterialConstituentSet](https://ifc43-docs.standards.buildingsmart.org/IFC/RELEASE/IFC4x3/HTML/lexical/IfcMaterialConstituentSet.htm), [IfcMaterialResource](https://ifc43-docs.standards.buildingsmart.org/IFC/RELEASE/IFC4x3/HTML/ifcmaterialresource/content.html)
- LOD: [BIMForum LOD Specification 2015 (reprint)](https://bimforum.org/wp-content/uploads/2022/06/BIMForum_LOD_2015_reprint.pdf), [BD+C — LOD standard](https://bdcnetwork.com/level-development-will-new-standard-bring-clarity-bim-model-detail?page=12)
- Dinding dan finishing: [Modul Gambar Dinding, Kusen dan Plafond (Jayabaya)](https://materiajar.jayabaya.ac.id/Ir__HURIP_HIDAYAT_MM__14022026132917_Gambar_Dinding,_Kusen_dan_Plafond.pdf), [Archify — ketebalan plesteran](https://www.archify.com/id/product/mortar-utama/updates/detail/ketebalan-plesteran-dinding-yang-ideal-agar-bangunan-kokoh), [Mowilex — perekat bata](https://mowilexbc.com/standar-ketebalan-perekat-bata-merah/), [Detik — bata merah, hebel, batako](https://www.detik.com/properti/arsitektur/d-7981280/bingung-bikin-dinding-pakai-bata-merah-hebel-atau-batako-ini-plus-minusnya), [Sika — wall finishing](https://idn.sika.com/dms/getdocument.get/2430ae2c-7fe7-4b22-9bd1-d93d9932641b/Newsletter%2010%20-%20Solusi%20Wall%20Finishing.pdf)
- Struktur: [Buku Saku Prinsip Membangun RLH (PUPR)](https://krs.perumahan.pu.go.id//be/assets/buku/Buku-Saku-Prinsip-Membangun-RLH.pdf), [Buku Saku Petunjuk Konstruksi Bangunan Sederhana 2024 (PUPR)](https://ibmpks.pu.go.id/assets/public/05__BUKU_SAKU_PETUNJUK_KONSTRUKSI_BANGUNAN_SEDERHANA_2024.pdf), [Lampiran Perbup Fakfak — bangunan gedung](https://dpmptsp.fakfakkab.go.id/assets/berkas/perda/LAMPIRAN_PERBUP_PENYELENGGARAAN_BANGUNAN_GEDUNG-halaman-273-294.pdf), [Tugas akhir UNDIP — rumah tahan gempa](https://eprints2.undip.ac.id/id/eprint/52552/4/03.%20BAB%202_TUGAS%20AKHIR_BERLIANA%20DHANIETA%20.T.K.%20DAN%20YULIA%20DWI%20R..pdf), [Archify — ring balok](https://www.archify.com/ph/archifynow/ring-balok-rumah-tips-dan-pemasangan)

Sumber eksternal sebagian besar hanya terbaca sebagai cuplikan hasil pencarian. Dua Buku Saku PUPR adalah sumber resmi yang paling penting dan **harus dibaca utuh** sebelum katalog struktur dibekukan.

## Riwayat revisi

| Versi | Tanggal | Perubahan |
| --- | --- | --- |
| v1.0 | 2026-12-09 | Riset fondasi data pertama: jawaban Q1–Q6, pemetaan IFC/LOD, katalog awal, usulan MCP dan urutan tahap. |
