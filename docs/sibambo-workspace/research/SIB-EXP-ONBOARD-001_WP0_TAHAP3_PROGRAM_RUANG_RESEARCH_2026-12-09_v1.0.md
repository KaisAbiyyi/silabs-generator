# WP0 · Riset Tahap 3 Onboarding — Program Ruang dan Batas Realistis

| Item | Nilai |
| --- | --- |
| ID | SIB-EXP-ONBOARD-001 · WP0 (bagian C: tahap 3) |
| Versi | v1.0 |
| Tanggal | 2026-12-09 (Asia/Jakarta) |
| Penulis | Claude Opus 5.5 (`claude-opus-5-5`) |
| Status | **DRAFT riset — menunggu review owner (gate WP0)**. Belum ada kode. |
| Cakupan | Tahap 3: pengguna memilih ruang apa saja dan berapa banyak, dibatasi angka yang realistis. |
| Sebelumnya | [Tahap 1 — profil penghuni](SIB-EXP-ONBOARD-001_WP0_TAHAP1_PROFIL_PENGHUNI_RESEARCH_2026-12-09_v1.0.md) · [Tahap 2 — lokasi dan tapak](SIB-EXP-ONBOARD-001_WP0_TAHAP2_LOKASI_TAPAK_RESEARCH_2026-12-09_v1.0.md) |
| Terkait | [Catatan arah Editor detail](SIB-EDITOR-DETAIL-001_CATATAN_ARAH_EDITOR_DAN_METADATA_2026-12-09_v1.0.md), [riset Editor detail](SIB-EDITOR-DETAIL-001_RISET_FONDASI_DATA_2026-12-09_v1.0.md) |

---

## 1. Ringkasan

1. **Batas datang dari tiga sumber, bukan dari satu angka maksimal.** (a) Jumlah dan usia penghuni dari tahap 1, (b) luas lantai yang boleh dibangun dari tahap 2, (c) batas teknis Builder. "20 kamar" ditolak bukan karena angka 20, tapi karena tidak muat di lahan dan tidak sesuai jumlah penghuni.
2. **Ruang sudah terisi saran saat layar dibuka.** Jumlah kamar disarankan dari komposisi penghuni; ruang khusus (musholla, jemur, kamar ART, dll.) sudah tercentang dari tahap 1. Pengguna tinggal mengoreksi.
3. **Setiap ruang punya ukuran S / M / L**, bukan isian meter persegi bebas. Angka awalnya mengikuti standar Indonesia dan Data Arsitek (Neufert), dan diberi label "usulan, perlu validasi arsitek".
4. **Bar anggaran luas bergerak langsung.** Total luas ruang + sirkulasi dibandingkan dengan luas lantai maksimal. Kalau lewat, aplikasi menjelaskan **berapa m² kelebihannya** dan **ruang mana yang paling mudah dikecilkan**, bukan sekadar menolak.
5. **Kedekatan antar-ruang cukup 5 kartu**, bukan matriks penuh. Isinya sudah terisi dari sinyal tahap 1 (dapur kotor dekat servis, ruang tenang jauh dari ruang tamu).
6. **Ada konflik dengan Builder sekarang:** kontrak BMB-032 membatasi **maksimal 12 ruang**, `bedrooms` 0–6, `bathrooms` 0–4, dan menata ruang **berderet satu baris**. Rumah realistis bisa lebih dari 12 ruang kalau ruang servis dihitung. Ini keputusan PLAN (§7).

---

## 2. Dasar angka

### 2.1 Luas minimum rumah

| Angka | Sumber | Catatan |
| --- | --- | --- |
| **9 m² per jiwa** untuk rumah tapak, boleh dipenuhi bertahap | Lampiran PP 12/2021; Kepmen Kimpraswil 403/2002; SNI 03-1733-2004 | Dasarnya kebutuhan udara segar per orang. Angka yang paling konsisten antar-sumber. |
| Dewasa 6,4–9,6 m², anak 3,2–4,8 m² per orang | SNI 03-1733-2004 (dikutip jurnal) | Angka anak **tidak konsisten** antar-sumber (ada yang menulis 4,6). Tidak dipakai sebagai aturan. |
| 11,89 m² per jiwa (47,56 m² untuk 4 orang) | Kajian Puslitbang Permukiman 2011 (simulasi ruang gerak) | Usulan revisi, bukan aturan. Dipakai sebagai batas "nyaman". |

**Dipakai di prototype:** peringatan bila total luas ruang < 9 m² × jumlah penghuni; label "nyaman" bila ≥ 11,9 m² × penghuni.

### 2.2 Ukuran ruang (katalog awal)

Sumber rentang: Data Arsitek (Neufert) seperti dikutip jurnal: kamar tidur utama 12–15 m², ruang keluarga 12–18 m², KM/WC 1,8–2,2 m². Kementerian PUPR (2017, dikutip): kamar tidur minimal 3×3 m. Kajian PU 2011: kamar tidur utama 8,84 m², KM/WC 2,05 m², ruang keluarga + makan 12,30 m².

| Ruang (`kind` BMB-032) | S | M | L | Catatan |
| --- | --- | --- | --- | --- |
| Kamar tidur utama (`bedroom`) | 9 m² (3×3) | 12 m² (3×4) | 16 m² (4×4) | S = minimum PUPR; M–L = rentang Neufert |
| Kamar tidur lain (`bedroom`) | 7,5 m² (2,5×3) | 9 m² (3×3) | 12 m² (3×4) | S di bawah 3×3 → diberi label "kecil" |
| Kamar ART (`bedroom`) | 6 m² (2×3) | 7,5 m² | — | |
| Kamar mandi (`bath`) | 2,4 m² (1,2×2) | 3 m² (1,5×2) | 4,5 m² (1,5×3) | Di atas rentang Neufert 1,8–2,2 m² karena ada area basah/shower |
| WC tamu (`bath`) | 1,5 m² | — | — | |
| Ruang tamu (`living`) | 6 m² | 9 m² | 12 m² | Opsional (tahap 1, D1) |
| Ruang keluarga (`living`) | 9 m² | 12 m² | 18 m² | Rentang Neufert |
| Ruang makan (`other`) | 6 m² | 9 m² | 12 m² | Bisa digabung ruang keluarga |
| Dapur / dapur bersih (`kitchen`) | 4,5 m² | 6 m² | 9 m² | |
| Dapur kotor (`kitchen`) | 3 m² | 4,5 m² | 6 m² | Muncul bila `kitchenMode = wet+dry` |
| Ruang kerja (`other`) | 4,5 m² | 6 m² | 9 m² | Muncul bila ada WFH (tahap 1, C1) |
| Ruang ibadah (`other`) | 2,4 m² | 4 m² | 6 m² | |
| Ruang cuci/jemur (`other`) | 3 m² | 4,5 m² | 6 m² | Bisa di luar (tidak dihitung luas lantai) |
| Gudang (`other`) | 2 m² | 3 m² | 4,5 m² | |
| Ruang usaha/toko (`other`) | 6 m² | 9 m² | 15 m² | Akses langsung dari depan |
| Teras (`other`) | 3 m² | 6 m² | 9 m² | Luar ruang |
| Carport motor / mobil (`other`) | 3 m² / 15 m² (3×5) | — / 30 m² (2 mobil) | — | Luar ruang, makan luas **lahan** |
| Tangga (`hall`) | otomatis | | | Ditambahkan otomatis bila ≥ 2 lantai; luasnya diputuskan di PLAN |

**Semua angka di tabel ini usulan awal untuk prototype**, dirangkum dari sumber sekunder. Harus divalidasi arsitek sebelum dipakai di luar demo. Bentuk persegi (3×4, dll.) hanya ilustrasi; denah final dibuat agent.

### 2.3 Sirkulasi

Tidak ditemukan standar resmi untuk rumah tapak. Sumber yang ada menyebut sekitar 30% (studi rusun dan skripsi yang mengutip Permen PUPR 7/2022, belum diverifikasi), dan 20–30% sering dipakai sebagai asumsi awal program ruang.

**Dipakai di prototype:** sirkulasi **20%** dari total luas ruang dalam, ditampilkan sebagai baris tersendiri di bar anggaran dan diberi label asumsi. Pengguna tidak mengubahnya; arsitek/owner bisa mengubah lewat konfigurasi.

---

## 3. Batas realistis

### 3.1 Tiga lapis batas

| Lapis | Jenis | Aturan | Bila dilanggar |
| --- | --- | --- | --- |
| **B1 · Teknis** | Keras | Batas kontrak Builder sekarang: kamar tidur 0–6, kamar mandi 0–4, total ruang ≤ 12 (BMB-032) — **lihat §7, mungkin dinaikkan** | Stepper berhenti; teks "maksimal untuk versi ini" |
| **B2 · Lahan** | Keras | Total luas lantai (ruang dalam + sirkulasi) ≤ luas tapak maksimal × jumlah lantai. Luas tapak maksimal dari tahap 2 (KDB × luas lahan, bisa asumsi). Ruang luar (teras, carport, jemur luar) + tapak bangunan ≤ luas lahan | Tombol "Lanjut" nonaktif + penjelasan: kelebihan X m², saran ruang yang bisa dikecilkan (urut dari luas terbesar yang bukan prioritas tinggi di tahap 1 F2) |
| **B3 · Penghuni** | Lunak (peringatan) | Kamar tidur dalam rentang saran (§3.2); kamar mandi ≥ 1; luas total ≥ 9 m² × penghuni | Kartu kuning, boleh tetap lanjut |

Jumlah lantai: dipilih 1 atau 2 di prototype (tahap 2 `maxFloors` sebagai batas atas bila diisi). Bila B2 gagal di 1 lantai tapi lolos di 2 lantai, aplikasi menyarankan 2 lantai.

### 3.2 Saran jumlah kamar tidur dari penghuni

Tahap 1 hanya menyimpan **jumlah per kelompok usia** (tidak menanyakan jenis kelamin). Karena itu saran diberikan sebagai **rentang**, diadaptasi dari Canadian National Occupancy Standard (maks. 2 orang per kamar; pasangan berbagi; dewasa lajang ≥ 18 tahun kamar sendiri; anak < 5 tahun boleh berbagi; anak sejenis kelamin < 18 tahun boleh berbagi):

- **Minimum** = 1 (kamar utama untuk pasangan/orang tua) + ⌈(balita + anak sekolah + remaja) / 2⌉ + lansia (kamar sendiri, satu per pasangan lansia dihitung 1) + dewasa lain (≥ 18 tahun selain pasangan utama).
- **Maksimum wajar** = minimum + jumlah anak yang bisa berbagi (agar tiap anak bisa kamar sendiri) + 1 kamar tamu bila tahap 1 menyebut kerabat sering menginap.
- **Kamar ART** dihitung terpisah, bila tahap 1 B1 `liveInHelper > 0`.
- Lansia atau kebutuhan akses tanpa undakan (tahap 1 B3) → minimal satu kamar + kamar mandi di lantai dasar (**batasan wajib**).

Rumus ini **heuristik usulan**, bukan aturan resmi Indonesia. Karena jenis kelamin tidak ditanyakan, minimum bisa terlalu rendah untuk dua anak beda jenis kelamin di atas 5 tahun; teks bantuan menjelaskan ini dan pengguna bebas menambah dalam batas B1/B2.

### 3.3 Saran kamar mandi

Tidak ditemukan rasio resmi. **Heuristik usulan:** 1 kamar mandi untuk 1–3 kamar tidur, 2 untuk 4–5 kamar tidur, tambah 1 bila ada kamar mandi dalam di kamar utama yang dipilih pengguna, tambah WC tamu bila tahap 1 menunjukkan tamu formal sering. Ditandai heuristik.

---

## 4. Kedekatan antar-ruang

Arsitek memakai **matriks kedekatan** (setiap pasangan ruang) lalu **diagram gelembung**; panduan menyarankan 3–4 tingkat hubungan saja. Matriks penuh terlalu berat untuk pengguna awam, jadi:

- **Tingkat:** *harus bersebelahan* · *sebaiknya dekat* · *sebaiknya jauh*. (Netral = tidak ditulis.)
- **Diisi otomatis** dari aturan + tahap 1, lalu ditampilkan **maksimal 5 kartu** yang paling berpengaruh untuk dikonfirmasi:

| Pasangan | Default | Dari sinyal |
| --- | --- | --- |
| Dapur ↔ ruang makan | harus bersebelahan | selalu |
| Dapur kotor ↔ area cuci/jemur/servis | sebaiknya dekat | `kitchenMode = wet+dry` |
| Ruang tamu ↔ kamar tidur | sebaiknya jauh | `privacyGradient` rendah (tamu cukup di depan) |
| Ruang kerja ↔ ruang keluarga/tamu | sebaiknya jauh | `quietZones` berisi WFH |
| Kamar lansia ↔ kamar mandi | harus bersebelahan | lansia atau `stepFreeNeed` |
| Ruang usaha ↔ pintu depan, jauh dari kamar | harus bersebelahan / sebaiknya jauh | ruang usaha dipilih |
| Ruang ibadah ↔ kamar mandi (wudhu) | sebaiknya dekat | ruang ibadah dipilih |

Matriks lengkap tetap disimpan di keluaran (untuk agent), termasuk pasangan yang tidak ditampilkan.

---

## 5. Alur layar Tahap 3 — "Ruang Apa Saja?"

| # | Layar | Interaksi |
| --- | --- | --- |
| P1 | Jumlah lantai | 1 / 2 lantai (default dari kecocokan anggaran) |
| P2 | Pilih ruang | Kartu per jenis ruang: stepper jumlah + pilihan S/M/L. Sudah terisi saran. Bar anggaran luas menempel di bawah layar: ruang dalam · sirkulasi 20% · sisa/kelebihan, plus indikator m² per penghuni |
| P3 | Kedekatan | Maks. 5 kartu konfirmasi (§4) |
| P4 | Suasana per ruang (opsional) | Chip per ruang: terang/teduh, terbuka/tertutup, tenang; finishing yang disukai (mengisi KF-E-04 lama) |
| P5 | Ringkasan kebutuhan | Semua butir dari tahap 1–3, dinilai "benar / perlu dibetulkan / salah"; tombol "Mulai desain" mengirim ke agent |

Pola UX dari configurator rumah komersial (Planner 5D, konfigurator garden room, Urban Splash): **luas dan biaya dihitung ulang setiap pilihan**, ukuran diatur dengan slider/stepper, dan respons harus instan. Di prototype hanya luas yang dihitung; biaya tidak (belum ada katalog harga).

---

## 6. Keluaran — `room-program-v1` (sketsa)

```json
{
  "schemaVersion": "room-program-v1",
  "programId": "demo-keluarga-muda",
  "dataClass": "dummy",
  "floors": 1,
  "circulationFactor": {"value": 0.2, "assumption": true},
  "rooms": [
    {"roomId": "kt-utama", "kind": "bedroom", "label": "Kamar tidur utama", "size": "M", "areaM2": 12, "floor": 1, "source": "suggested", "atmosphere": ["tenang", "teduh"]},
    {"roomId": "dapur-kotor", "kind": "kitchen", "label": "Dapur kotor", "size": "S", "areaM2": 3, "floor": 1, "source": "signal:kitchenMode"}
  ],
  "adjacency": [
    {"a": "dapur", "b": "ruang-makan", "level": "must-adjacent", "source": "rule", "confirmed": true}
  ],
  "budget": {"interiorM2": 74, "circulationM2": 14.8, "totalM2": 88.8, "maxFloorAreaM2": 97.2, "dependsOnAssumption": true, "status": "ok"},
  "warnings": [{"code": "AREA_BELOW_COMFORT", "detail": "88,8 m² untuk 4 orang (22,2 m²/orang) — di atas minimum 9 m²/orang."}],
  "hardConstraints": [{"code": "GROUND_FLOOR_BEDROOM", "from": "occupant-profile.stepFreeNeed"}]
}
```

Angka di atas ilustrasi bentuk.

Aturan:
1. `room-program-v1` adalah **masukan agent**. Konversi ke `room-brief-v1` (Builder BMB-032) hanya untuk demo cepat "kotak berderet"; desain sebenarnya dibuat agent di Editor lewat MCP.
2. Setiap ruang menyimpan `source` (`user`, `suggested`, `signal:<id>`), supaya ringkasan bisa menjelaskan asal saran.
3. `hardConstraints` terpisah dari preferensi; agent tidak boleh melanggarnya tanpa menjelaskan.
4. Agent membaca tiga dokumen lewat tool MCP baca-saja yang sama untuk semua client: `occupant-profile-v1`, `site-context-v1`, `room-program-v1`.

---

## 7. Konflik dengan kontrak Builder sekarang (keputusan PLAN)

| Kontrak BMB-032 | Masalah | Pilihan |
| --- | --- | --- |
| Total ruang 1–12 | Rumah 3 KT + 2 KM + tamu + keluarga + makan + 2 dapur + jemur + ibadah + gudang = 13 | (a) Naikkan batas di Builder; (b) ruang luar dan servis kecil tidak dihitung; (c) `room-brief` tetap ≤ 12 hanya untuk demo, agent memakai `room-program-v1` tanpa batas 12 |
| Ruang berderet satu baris (+X) | Bukan denah nyata | Usulan: tetap hanya untuk demo cepat; denah nyata dari agent |
| `survey-v1` hanya bedrooms/bathrooms/size | Tidak memuat kedekatan, ukuran per ruang, lantai | `room-program-v1` menggantikan `survey-v1` sebagai sumber; `survey-v1` diturunkan bila masih dibutuhkan |

**Diputuskan owner 2026-12-09:** pilihan (c). Tidak mengubah Builder di WP onboarding; perluasan Builder masuk track Editor detail.

---

## 8. Yang belum terbukti

| Klaim | Status |
| --- | --- |
| Angka S/M/L sesuai praktik arsitek Indonesia | **Usulan**, dari kutipan sekunder; perlu validasi arsitek |
| Sirkulasi 20% wajar untuk rumah tapak | **Asumsi**; tidak ada standar yang terverifikasi |
| Heuristik kamar tidur dan kamar mandi | **Heuristik**, bukan aturan resmi |
| Pengguna paham bar anggaran luas | **NOT_RUN**, uji owner |
| Kepmen 403/2002 masih berlaku | **Belum diverifikasi**; PP 12/2021 memakai angka 9 m²/jiwa yang sama |

---

## 9. Keputusan yang dibutuhkan dari owner

Semua disetujui owner pada 2026-12-09:

1. ~~Batas 12 ruang~~ → **pilihan (c)**: `room-brief-v1` tetap ≤ 12 ruang hanya untuk demo kotak berderet; agent memakai `room-program-v1` tanpa batas 12. Builder tidak diubah di track onboarding.
2. ~~Sirkulasi~~ → **20%**, asumsi tetap berlabel.
3. ~~Jumlah lantai~~ → **1–2 lantai** di prototype.
4. ~~Biaya~~ → **ditunda** sampai katalog material track Editor detail ada.

---

## 10. Sumber

- Luas per jiwa: [Lampiran PP 12/2021](https://jdih.pkp.go.id/produk-hukum/file/lamp-pp-nomor-12-tahun-2021_1781487484.pdf), [Kepmen 403/2002 (Disperkimtan Kutai Barat)](https://disperkimtan.kutaibaratkab.go.id/admin/dashboard/production/pusat/regulasi-kepmen/file/Keputusan%20Menteri%20PUPR%20No.%20403%20Tahun%202002%20-%20Pedoman%20Teknis%20Pembangunan%20Rumah%20Sehat.pdf), [SNI 03-1733-2004 (repositori UNIKOM)](https://repository.unikom.ac.id/32520/1/SNI%2003-1733-2004%20Tata%20Cara%20Perenc.%20Lingk.%20Perumahan%20di%20Perkotaan.pdf), [Jurnal Permukiman — luas minimal rumah sederhana](https://jurnalpermukiman.pu.go.id/index.php/JP/article/view/62), [Jurnal Standardisasi BSN](https://js.bsn.go.id/index.php/standardisasi/article/download/657/323), [Detik — syarat rumah sederhana sehat](https://www.detik.com/properti/arsitektur/d-6999911/syarat-rumah-sederhana-yang-sehat-ukuran-luas-struktur-dan-pencahayaan), [Detik — PKP soal rumah 18 m²](https://www.detik.com/properti/berita/d-7956033/pkp-sebut-rumah-subsidi-18-meter-sesuai-sni-bisa-dihuni-keluarga-1-anak)
- Ukuran ruang: [Jurnal Permukiman (PDF)](https://jurnalpermukiman.pu.go.id/index.php/JP/article/viewFile/62/pdf_1), [Trisakti Agora — besaran ruang rusun](https://e-journal.trisakti.ac.id/index.php/agora/article/view/9755/7851), [Arsitekta TAU](https://jurnal.tau.ac.id/index.php/arsitekta/article/download/199/192), [Liputan6 — ukuran ideal kamar tidur](https://www.liputan6.com/hot/read/8245133/ukuran-ideal-kamar-tidur)
- Sirkulasi: [UNDIP skripsi BAB II](https://eprints2.undip.ac.id/id/eprint/16815/2/BAB%20II_Alfiyani%20Rismayanti.pdf), [SIAR UMS — rumah dua unit](https://proceedings.ums.ac.id/siar/article/download/7422/6766/14184)
- Hunian dan kamar: [CMHC — National Occupancy Standard](https://cmhc-schl.gc.ca/professionals/industry-innovation-and-leadership/industry-expertise/affordable-housing/provincial-territorial-agreements/investment-in-affordable-housing/national-occupancy-standard), [Statistics Canada — housing suitability](https://www12.statcan.gc.ca/census-recensement/2016/ref/guides/005/98-500-x2016005-eng.cfm)
- Kedekatan: [illustrarch — matrix diagram](https://illustrarch.com/articles/architectural-diagrams/79132-matrix-diagram-architecture.html), [illustrarch — bubble diagram residential](https://illustrarch.com/articles/architectural-diagrams/98402-bubble-diagram-residential-layout.html), [Vectorworks — bubble diagram](https://app-help.vectorworks.net/2025/eng/VW2025_Guide/Programming/Creating_a_bubble_diagram.htm)
- UX configurator: [Avada Media — home planner](https://avada-media.ua/en/portfolio/home-planner), [Salesqueze — garden room configurator](https://salesqueze.com/blog/garden-room-design-software/), [Unity — House by Urban Splash](https://blog.unity.com/es/aec/how-house-by-urban-splash-is-working-to-solve-the-housing-crisis-with-unity-and-furioos)

Sebagian besar sumber hanya terbaca sebagai cuplikan hasil pencarian. Angka aturan harus dicek ke teks resmi sebelum dipakai di luar prototype.

## Riwayat revisi

| Versi | Tanggal | Perubahan |
| --- | --- | --- |
| v1.0 | 2026-12-09 | Draft riset pertama tahap 3 (program ruang). |
| v1.0 (catatan) | 2026-12-09 | Keputusan owner: opsi (c) batas 12 ruang, sirkulasi 20%, 1–2 lantai, biaya ditunda. |
