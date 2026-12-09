# WP0 · Riset Tahap 2 Onboarding — Lokasi dan Tapak

| Item | Nilai |
| --- | --- |
| ID | SIB-EXP-ONBOARD-001 · WP0 (bagian B: tahap 2) |
| Versi | v1.0 |
| Tanggal | 2026-12-09 (Asia/Jakarta) |
| Penulis | Claude Opus 5.5 (`claude-opus-5-5`) |
| Status | **DRAFT riset — menunggu review owner (gate WP0)**. Belum ada kode. |
| Cakupan | Tahap 2: pengguna menandai lokasi dan lahan di peta; agent menerima gambaran umum lokasi. |
| Sebelumnya | [Tahap 1 — profil penghuni](SIB-EXP-ONBOARD-001_WP0_TAHAP1_PROFIL_PENGHUNI_RESEARCH_2026-12-09_v1.0.md) |
| Konteks | Prototype lokal (boleh internet), data dummy, agent-agnostic (Claude Code, Codex, Antigravity dulu). Urutan profil → lokasi → program ruang sudah ditetapkan owner; SRS akan diperbarui. |

---

## 1. Ringkasan

1. **Peta: MapLibre GL JS + Terra Draw** (keduanya open source). Terra Draw dipakai untuk menggambar batas lahan; mapbox-gl-draw sudah tidak aktif dirawat.
2. **Lahan bisa diisi tiga cara:** gambar poligon di peta, isi lebar × panjang, atau "belum tahu" dengan ukuran contoh. Semua tetap bisa dikoreksi.
3. **Arah utara tidak perlu ditanyakan.** Peta sudah menghadap utara, jadi orientasi lahan dihitung otomatis dari poligon. Pengguna cukup menandai **sisi mana yang menghadap jalan**.
4. **KDB, KLB, dan GSB tidak bisa diambil otomatis.** GISTARU dan Bhumi (ATR/BPN) tidak punya API publik yang terdokumentasi. Pengguna mengisi kalau tahu; kalau tidak, statusnya "tidak diketahui" dan agent memakai **asumsi yang diberi label**, bukan angka diam-diam.
5. **Agent menerima `site-context-v1`**: JSON netral berisi titik, lahan, orientasi, lintasan matahari (dihitung lokal), iklim, elevasi, dan lingkungan sekitar dari OpenStreetMap. Ditambah **satu gambar peta statis** untuk agent yang bisa membaca gambar. Semua lewat tool MCP baca-saja yang sama untuk semua client.
6. **Risiko bencana masuk, berlapis dan diberi label "indikatif"** (keputusan owner 2026-12-09, §4.3): tingkat bahaya per kabupaten dari ThinkHazard (API JSON tanpa kunci), indeks bahaya per titik dari InaRISK **jika** uji akses berhasil, dan tautan InaRISK selalu tampil. Bukan kajian risiko resmi.
7. **Keputusan owner 2026-12-09:** peta jalan OSM saja tanpa citra satelit (pilihan paling aman lisensinya); asumsi KDB 60% dan GSB depan 3 m disetujui; tombol GPS "Pakai lokasi saya" tidak dibuat dulu.

---

## 2. Apa yang dibutuhkan arsitek dari lokasi

Dari kebutuhan desain, bukan dari daftar data yang tersedia:

| Kebutuhan desain | Data yang dibutuhkan | Dari mana |
| --- | --- | --- |
| Ukuran dan bentuk bangunan maksimal | Luas dan bentuk lahan, KDB, KLB, GSB depan/samping/belakang | Pengguna (gambar atau isi angka) |
| Letak pintu masuk, carport, dan teras | Sisi lahan yang menghadap jalan, jenis jalan | Pengguna menandai sisi; OSM untuk jenis jalan |
| Orientasi massa dan bukaan | Arah utara, lintasan matahari, arah angin | Dihitung dari poligon dan koordinat |
| Zonasi tenang/ramai | Sumber bising di sekitar: jalan besar, sekolah, pasar, tempat ibadah | OSM (Overpass) |
| Privasi dan pemandangan | Bangunan tetangga, ruang hijau, sungai | OSM; Google Open Buildings opsional |
| Kenyamanan termal | Suhu, kelembapan, curah hujan | Open-Meteo |
| Lantai dan pondasi | Elevasi, perkiraan kemiringan | Open-Meteo elevation (DEM 90 m, kasar) |
| Risiko | Banjir, longsor, gempa | InaRISK — manual di prototype |

Prinsip orientasi tropis untuk agent (dari literatur Indonesia):
- **Bukaan terbaik menghadap utara dan selatan**; panas matahari tinggi di sisi timur dan barat.
- **Massa bangunan memanjang timur–barat** jika lahan memungkinkan.
- **Sisi barat paling panas**; kurangi bukaan atau beri peneduh.
- **Ventilasi silang** butuh bukaan di sisi yang berlawanan.
- Angka luas bukaan SNI 03-6572-2001 berbeda antar-sumber (5% atau 5–10% luas lantai). **Belum diverifikasi ke teks SNI resmi**, jadi tidak dipakai sebagai aturan keras.

---

## 3. Pilihan teknologi dan batas pemakaian

| Komponen | Pilihan | Batas penting | Keputusan untuk prototype |
| --- | --- | --- | --- |
| Library peta | MapLibre GL JS | Open source | **Dipakai** |
| Gambar poligon | Terra Draw (+ `maplibre-gl-terradraw`) | MIT; mode poligon dan persegi panjang bawaan | **Dipakai** |
| Peta dasar jalan | Tile OSM `tile.openstreetmap.org` | Wajib atribusi "© OpenStreetMap"; dilarang unduh massal dan offline; pemakaian berat bisa diblokir tanpa pemberitahuan | **Dipakai untuk demo lokal** (volume kecil). Tidak boleh pre-cache area. |
| Citra satelit | Esri World Imagery | Lisensi Esri Master License Agreement, atribusi "Powered by Esri" + penyedia data; status "gratis" untuk aplikasi umum **tidak jelas** | **Tidak dipakai** (keputusan owner: pilih yang paling aman). Bisa ditinjau ulang setelah Terms of Use dibaca. |
| Cari alamat | Nominatim (OSM) | Maks. 1 request/detik untuk seluruh aplikasi; wajib User-Agent sendiri; **autocomplete di sisi klien dilarang** | **Dipakai, cari saat tekan Enter**, bukan saat mengetik. Hasil di-cache. |
| Lingkungan sekitar | Overpass API | Batas per IP, default timeout 180 detik; jangan paralel; komersial harus server sendiri | **Dipakai, 1 query per lokasi**, radius 150 m, hasil di-cache di disk D:. |
| Matahari | `suncalc` (BSD) | Dihitung lokal, tanpa jaringan. **Konvensi azimuth berbeda antar-fork** | **Dipakai**, versi asli `mourner/suncalc`. Konvensi dikunci di plan dan diuji. |
| Iklim | Open-Meteo | Gratis untuk non-komersial, CC BY 4.0, < 10.000 call/hari; status data historis gratis **tidak konsisten antar-sumber** | **Dipakai** untuk ringkasan iklim. Kalau data historis ternyata berbayar, pakai normal iklim/forecast dan tandai. |
| Elevasi | Open-Meteo Elevation | Copernicus DEM GLO-90 (90 m), atribusi Copernicus + Open-Meteo | **Dipakai**, ditandai "kasar, bukan ukur lahan". |
| Bangunan sekitar | Google Open Buildings v3 | CC BY 4.0 atau ODbL; Indonesia tercakup; data besar per sel | **Tidak di prototype pertama**; OSM sudah cukup. |
| Risiko bencana | ThinkHazard (GFDRR), InaRISK BNPB, JRC GloFAS | Lihat §4.3 | **Berlapis**, lihat §4.3. |
| Zonasi | GISTARU, Bhumi | Portal publik; tidak ditemukan API publik; data RDTR belum lengkap dan ada inkonsistensi | **Manual**: pengguna mengisi atau "tidak diketahui". |

Kepatuhan: semua atribusi ditampilkan di pojok peta dan disalin ke `site-context-v1.attributions[]`. Kebijakan Nominatim juga meminta asisten AI yang menyarankan layanannya menjelaskan batas pemakaiannya ke pengguna; README prototype memuat batas ini.

---

## 4. Alur layar Tahap 2 — "Di Mana Rumahmu?"

| # | Layar | Interaksi | Hasil | Bisa dilewati |
| --- | --- | --- | --- | --- |
| L0 | Pemberitahuan lokasi | "Lokasi ini akan dikirim ke model AI yang kamu pilih untuk membantu desain. Ini data contoh/prototype." Tombol Lanjut / Lewati tahap | `consent.location` | Ya (seluruh tahap) |
| L1 | Cari lokasi | Kotak cari (Enter) atau geser peta. Tanpa tombol GPS (keputusan owner) | Peta mendekat ke area | — |
| L2 | Taruh pin | Klik/tap di peta; pin bisa digeser | `site.point` | Tidak, jika tahap tidak dilewati |
| L3 | Lahan | Tiga tab: **Gambar di peta** (poligon/persegi) · **Isi ukuran** (lebar × panjang + putar agar sejajar jalan) · **Belum tahu** (pilih contoh 6×12 = 72 m², 8×15 = 120 m², 10×20 = 200 m²) | `site.lot` + `lot.source` | Ya → `unknown` |
| L4 | Sisi jalan | Klik salah satu sisi lahan yang menghadap jalan (bisa lebih dari satu untuk lahan hook) | `lot.frontEdges[]` | Ya → agent menebak dari jalan OSM terdekat, ditandai tafsiran |
| L5 | Aturan lahan | Isi KDB (%), KLB, GSB depan/samping/belakang (m), maks. lantai. Setiap isian punya tombol **Tidak tahu** dan tautan GISTARU | `site.rules` | Ya, per isian |
| L6 | Ringkasan lokasi | Kartu: luas lahan, arah hadap, perkiraan luas lantai dasar maksimal, iklim singkat, catatan sekitar ("dekat jalan besar di sisi utara"). Tombol koreksi per butir | — | — |

Catatan penting di layar (wajib tampil):
- "Batas yang kamu gambar **bukan batas kavling resmi**. Pakai sertifikat atau hasil ukur untuk angka pasti."
- Bila KDB/GSB "tidak diketahui": "Kami pakai **asumsi** sementara. Cek aturan setempat (RDTR/Perda) sebelum membangun."

### 4.1 Batas wajar isian

| Isian | Batas prototype | Alasan |
| --- | --- | --- |
| Luas lahan | 30–2.000 m² | Rumah tinggal tapak; di luar itu tampilkan peringatan, bukan tolak |
| Sisi lahan terpendek | ≥ 3 m | Di bawah itu denah tidak masuk akal |
| Jumlah titik poligon | 3–12 | Cukup untuk lahan tidak beraturan |
| KDB | 10–100% | Persentase |
| GSB | 0–20 m | Rumah tinggal |
| Maks. lantai | 1–4 | Rumah tinggal |

Acuan ukuran rumah subsidi tapak (luas tanah 60–200 m², lebar muka kavling ≥ 5 m) dipakai hanya sebagai **contoh**, bukan aturan. Sumbernya keputusan menteri PKP/PUPR yang belum dibaca teks lengkapnya.

### 4.2 Perhitungan turunan (lokal, deterministik)

1. **Luas lahan**: luas poligon geodesik (atau lebar × panjang).
2. **Arah hadap**: azimuth garis normal sisi jalan, keluar dari lahan, diukur searah jarum jam dari utara (0° = utara, 90° = timur). Diberi label 8 arah mata angin.
3. **Luas tapak maksimal** = luas lahan × KDB. Area terbangun = poligon lahan dikurangi GSB (offset ke dalam). Bila KDB atau GSB tidak diketahui, pakai asumsi KDB 60% dan GSB depan 3 m, lalu set `assumption: true`. Angka asumsi ini **disetujui owner 2026-12-09**.
4. **Matahari**: posisi matahari jam 07, 09, 12, 15, 17 pada 21 Juni dan 21 Desember (suncalc), dikonversi ke konvensi yang sama dengan arah hadap.
5. **Sisi paling panas**: sisi lahan yang normalnya paling dekat ke barat (azimuth 270°).

Hasil 1–5 masuk ke ringkasan L6 dan ke `site-context-v1`; tahap 3 memakai luas lantai maksimal untuk membatasi jumlah dan ukuran ruang.

### 4.3 Risiko bencana di lokasi (keputusan owner 2026-12-09: masuk)

Tidak ada satu sumber yang sekaligus resmi, per titik, dan jelas lisensinya. Jadi dipakai tiga lapis, dari yang paling pasti bisa diakses:

| Lapis | Sumber | Yang didapat | Batas | Status di prototype |
| --- | --- | --- | --- | --- |
| R1 · Wilayah | ThinkHazard (GFDRR/Bank Dunia) | Tingkat bahaya (sangat rendah–tinggi) per kabupaten/provinsi untuk banjir sungai, banjir pesisir, gempa, longsor, tsunami, gunung api, panas ekstrem. API JSON, tanpa kunci. | **Bukan per titik**: nilai maksimum dalam satu wilayah administrasi. Lisensi data berbeda per jenis bahaya; lapisan banjir berasal dari data Fathom yang tidak dibuka. Kode GPL-3.0. | **Dipakai**, ditampilkan sebagai "tingkat bahaya di kabupaten ini". Hanya levelnya yang disimpan, tidak mendistribusikan ulang data mentah. |
| R2 · Titik | InaRISK BNPB (ArcGIS REST, lapisan berawalan `INDEKS_BAHAYA_…`) | Indeks bahaya di koordinat pin (banjir, longsor, gempa, dll.), sumber resmi Indonesia | Endpoint ada (port 6443, ada server cadangan), tapi **tidak ada dokumentasi API publik, parameter identify, atau lisensi**. Bisa berubah atau menolak akses. | **Uji akses dulu** (tugas bukti terbatas di implementasi): satu request `?f=pjson` dan satu identify di satu titik. Kalau berhasil → dipakai dan ditandai "sumber BNPB, belum ada izin resmi, hanya demo". Kalau gagal → lapis ini `not-fetched`. |
| R3 · Tautan | inarisk.bnpb.go.id | Pengguna melihat peta resmi sendiri | — | **Selalu tampil.** |

Cadangan yang **tidak** dipakai di prototype pertama:
- **JRC GloFAS flood hazard** (Copernicus, bebas dan terbuka): peta kedalaman banjir sungai untuk periode ulang 10–500 tahun, tapi berbentuk GeoTIFF tanpa API titik dan dinyatakan bukan peta banjir resmi. Dipakai hanya kalau R2 gagal **dan** owner ingin angka per titik; caranya memotong satu tile Indonesia ke `D:` lalu membaca nilai titik secara lokal.
- **Desain Spektra Indonesia (Kementerian PU, SNI 1726:2019)**: memberi parameter gempa Ss dan S1 per koordinat untuk desain struktur. Sangat relevan untuk detail sipil (lihat catatan arah Editor), tapi alatnya web tanpa API yang terdokumentasi. Dicatat sebagai **riset terpisah** untuk tahap struktur.

Aturan tampilan dan untuk agent:
1. Setiap angka risiko memakai label **"indikatif, bukan kajian risiko resmi"** dan menyebut sumber serta tanggal ambil.
2. Agent boleh memakai risiko sebagai **pertimbangan desain** (misalnya lantai dasar dinaikkan kalau bahaya banjir tinggi, struktur lebih kuat kalau bahaya gempa tinggi), dan harus menyebutnya sebagai saran, bukan kewajiban hukum.
3. Hasil risiko di-cache per lokasi bersama `site-context-v1`; tidak diambil ulang setiap agent membaca.

---

## 5. Data lokasi untuk agent — `site-context-v1` (sketsa)

```json
{
  "schemaVersion": "site-context-v1",
  "siteId": "demo-site-keluarga-muda",
  "dataClass": "dummy",
  "point": {"lat": -7.000000, "lon": 110.000000, "source": "user-pin"},
  "lot": {
    "status": "answered",
    "source": "drawn",
    "polygonLonLat": [[110.0, -7.0], [110.00008, -7.0], [110.00008, -7.00011], [110.0, -7.00011]],
    "areaM2": 108.4,
    "frontEdges": [0],
    "facingAzimuthDeg": 0,
    "facingLabel": "utara",
    "officialBoundary": false
  },
  "rules": {
    "kdbPercent": {"status": "unknown", "assumedValue": 60, "assumption": true},
    "gsbFrontM": {"status": "answered", "value": 3},
    "maxFloors": {"status": "unknown"}
  },
  "derived": {
    "maxFootprintM2": {"value": 65.0, "dependsOnAssumption": true},
    "hottestEdge": 3,
    "sun": [{"date": "2026-06-21", "time": "15:00", "azimuthDeg": 300.1, "altitudeDeg": 38.2}]
  },
  "surroundings": {
    "source": "osm-overpass",
    "fetchedAt": "2026-12-09T10:00:00+07:00",
    "radiusM": 150,
    "roads": [{"name": "Jl. Contoh", "class": "residential", "side": "utara", "distanceM": 4}],
    "noiseSources": [{"kind": "school", "distanceM": 90, "direction": "timur"}],
    "green": [{"kind": "park", "distanceM": 120, "direction": "selatan"}],
    "water": []
  },
  "climate": {"source": "open-meteo", "meanTempC": 27.1, "annualRainMm": 2400, "status": "answered"},
  "elevation": {"source": "open-meteo-cop-dem-90m", "meters": 120, "precision": "kasar"},
  "risk": {
    "label": "indikatif, bukan kajian risiko resmi",
    "regional": {"source": "thinkhazard", "adminName": "Kabupaten Contoh", "status": "answered",
                 "levels": {"riverFlood": "high", "earthquake": "medium", "landslide": "low"}},
    "point": {"source": "inarisk", "status": "not-fetched"},
    "link": "https://inarisk.bnpb.go.id"
  },
  "snapshot": {"path": "site-snapshot.png", "widthPx": 1024, "heightPx": 1024, "northUp": true, "scaleBar": true},
  "attributions": ["© OpenStreetMap contributors", "Weather data by Open-Meteo.com (CC BY 4.0)", "Copernicus DEM"]
}
```

Angka di atas hanya ilustrasi bentuk, bukan hasil hitung.

Aturan yang perlu dikunci di plan:
1. **Semua isian punya `status`**: `answered` / `unknown` / `skipped` / `not-fetched` / `failed`. Agent tidak boleh mengisi sendiri tanpa label.
2. **Angka turunan yang bergantung pada asumsi** diberi `dependsOnAssumption: true`.
3. **Konvensi sudut dikunci**: derajat, 0° = utara, searah jarum jam. Semua library yang punya konvensi lain dikonversi di satu fungsi yang diuji.
4. **Koordinat poligon urutan `[lon, lat]`** (GeoJSON). Agent dan Builder menerima juga versi lokal dalam meter: titik pin = (0, 0), +X = timur, +Y = utara. Pemetaan ke sumbu Builder (+X ruang berderet, BMB-032) diputuskan di plan, bukan oleh agent.
5. **Snapshot peta** dirender di browser (north-up, skala, poligon lahan, sisi jalan disorot) lalu disimpan sebagai PNG di folder sesi di `D:`. Agent tanpa kemampuan gambar tetap cukup dengan JSON.
6. **Tidak ada panggilan jaringan dari agent.** Semua data eksternal diambil sekali oleh aplikasi lokal saat L6, di-cache, lalu dibaca agent lewat tool MCP `get_site_context` (baca-saja). Ini menjaga agent-agnostic dan mematuhi batas Nominatim/Overpass.
7. Bila satu sumber gagal (Overpass sibuk, Open-Meteo menolak), bagian itu `failed` dan tahap tetap bisa selesai.

---

## 6. Persona lokasi dummy

| ID | Pasangan profil (tahap 1) | Lahan | Kasus yang diuji |
| --- | --- | --- | --- |
| `demo-site-keluarga-muda` | `demo-keluarga-muda` | Persegi 8×15 m, hadap utara, KDB diketahui | Jalur normal |
| `demo-site-multigenerasi` | `demo-multigenerasi` | Tidak beraturan 5 titik, hook (2 sisi jalan) | Poligon tidak persegi, dua sisi depan |
| `demo-site-pensiun` | `demo-pensiun` | 10×20 m, hadap barat | Peringatan sisi panas di depan |
| `demo-site-usaha` | `demo-usaha-rumah` | 6×12 m, hadap jalan besar | Sumber bising, lahan sempit |
| `demo-site-tidak-tahu` | `demo-lewati-semua` | "Belum tahu", aturan semua tidak diketahui | Asumsi berlabel, tidak ada default diam-diam |

Titik pin dummy memakai area umum di kota (bukan alamat rumah nyata), dibulatkan ke 3 desimal (sekitar 100 m).

---

## 7. Yang belum terbukti

| Klaim | Status | Cara membuktikan |
| --- | --- | --- |
| Tile OSM dan Nominatim aman untuk demo lokal | **Asumsi** (volume kecil) | Catat jumlah request per sesi demo; harus jauh di bawah 1 request/detik. |
| Open-Meteo data historis/iklim gratis | **Tidak konsisten antar-sumber** | Uji 1 call di WP implementasi; kalau berbayar, pakai endpoint gratis dan tandai. |
| Esri World Imagery boleh dipakai | **Tidak dipakai** (keputusan owner) | Baca Terms of Use item World Imagery bila suatu saat ingin dinyalakan. |
| Endpoint InaRISK bisa dibaca per titik | **NOT_RUN** | Tugas bukti terbatas: satu `?f=pjson` dan satu identify; hasil menentukan lapis R2. |
| Konvensi azimuth suncalc | **Diketahui berbeda antar-fork** | Unit test: matahari tengah hari 21 Juni di lintang −7° harus di utara (azimuth sekitar 0°). |
| Agent memahami JSON + snapshot | **NOT_RUN** | Uji owner dengan client sendiri (aturan owner-driven MCP testing). |
| Angka SNI ventilasi | **Belum diverifikasi** | Baca dokumen SNI resmi sebelum dipakai sebagai batasan. |

---

## 8. Keputusan yang dibutuhkan dari owner

Semua sudah diputuskan owner pada 2026-12-09:

1. ~~Citra satelit~~ → **peta jalan OSM saja**, tanpa Esri (pilihan paling aman lisensinya).
2. ~~Asumsi aturan tidak diketahui~~ → **KDB 60%, GSB depan 3 m**, selalu diberi label asumsi.
3. ~~Tombol GPS~~ → **tidak dibuat dulu**.
4. ~~Risiko bencana~~ → **masuk**, tiga lapis indikatif (§4.3).

---

## 9. Masukan untuk revisi SRS

| SRS sekarang | Usulan |
| --- | --- |
| KF-E-02 (tapak, tahap 1) | Pindah jadi **tahap 2**. Arah utara tidak lagi ditanyakan (dihitung dari peta); pengguna menandai sisi jalan. |
| KS-17 (sumber data peta/iklim/elevasi berlisensi terbuka) | Sebutkan sumbernya: OSM, Nominatim, Overpass, Open-Meteo, Copernicus DEM, ThinkHazard; InaRISK bila uji akses berhasil. Tanpa citra satelit. |
| KF-E-06 (riset tapak oleh agent) | Agent **tidak** memanggil internet sendiri; menerima `site-context-v1` yang sudah diambil aplikasi lokal. |
| Bagian baru | Kontrak `site-context-v1` dan konvensi sudut/koordinat. |

---

## 10. Sumber

- MapLibre dan Terra Draw: [contoh resmi MapLibre + Terra Draw](https://maplibre.org/maplibre-gl-js/docs/examples/draw-geometries-with-terra-draw/), [Terra Draw (OSGeo)](https://www.osgeo.org/projects/terra-draw), [maplibre-gl-terradraw FOSS4G Europe 2025](https://talks.osgeo.org/foss4g-europe-2025/talk/UTUW8Z/)
- OSM: [Tile Usage Policy](https://operations.osmfoundation.org/policies/tiles/), [OSMF Licence FAQ](https://osmfoundation.org/wiki/Licence_and_Legal_FAQ), [Nominatim Usage Policy](https://operations.osmfoundation.org/policies/nominatim/), [Nominatim wiki](https://wiki.openstreetmap.org/wiki/Nominatim), [autosuggest dengan Nominatim](https://help.openstreetmap.org/questions/72116/autosuggest-with-nominatim/)
- Overpass: [Overpass API manual](https://dev.overpass-api.de/overpass-doc/en/preface/commons.html), [Overpass API wiki](https://wiki.openstreetmap.org/wiki/Overpass_API)
- Esri: [basemap attribution](https://Developers.arcgis.com/documentation/mapping-apis-and-services/deployment/basemap-attribution/), [World Imagery](https://goto.arcgis.com/maps/World_Imagery)
- Google Open Buildings: [situs resmi](https://sites.research.google/open-buildings/)
- Open-Meteo: [Terms](https://open-meteo.com/en/terms), [Pricing](https://open-meteo.com/en/pricing), [Elevation API](https://open-meteo.com/en/docs/elevation-api)
- Copernicus DEM: [Copernicus Dataspace](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM), [OpenTopography developers](https://www.opentopography.org/node/3158)
- SunCalc: [mourner/suncalc](https://github.com/mourner/suncalc)
- InaRISK: [materi BNPB pengenalan inaRISK 2024 (ITS)](https://www.its.ac.id/tgeofisika/wp-content/uploads/sites/33/2024/03/Materi-Kuliah-Tamu-Teknik-Geofisika-ITS_Pengenalan-inaRISK_23Maret2024.pdf), [materi BNPB 2022 (ITS)](https://www.its.ac.id/tgeofisika/wp-content/uploads/sites/33/2022/03/Materi-Guest-Lecture-Teknik-Geofisika-ITS_Pengenalan-inaRISK_BNPB.pdf), [metadata layer risiko banjir gis.bnpb.go.id](https://gis.bnpb.go.id/server/rest/services/inarisk/layer_risiko_banjir_JBTBPJ/MapServer/0/metadata)
- ThinkHazard: [API](https://gfdrr.github.io/thinkhazard/api), [FAQ](https://thinkhazard.org/en/faq), [data references](https://gfdrr.github.io/thinkhazard/data-references), [GitHub](https://www.github.com/GFDRR/thinkhazard)
- JRC GloFAS flood hazard: [README JRC](https://jeodpp.jrc.ec.europa.eu/ftp/jrc-opendata/CEMS-GLOFAS/flood_hazard/README.txt), [Earth Engine catalog v2.1](https://developers.google.com/earth-engine/datasets/catalog/JRC_CEMS_GLOFAS_FloodHazard_v2_1)
- Desain Spektra Indonesia (SNI 1726:2019): [Wastuloka UNR](https://www.ojs.unr.ac.id/index.php/wastuloka/article/download/1527/1222), [IJTech UI](https://ijtech.eng.ui.ac.id/article/view/4132)
- Tata ruang: [GISTARU — Geoplanning 2024](https://ejournal.undip.ac.id/index.php/geoplanning/article/view/52033), [Bhumi dibuka untuk publik (InfoPublik)](https://infopublik.id/kategori/layanan-publik/934702/bhumi-membuka-peta-pertanahan-untuk-publik-masyarakat-kini-bisa-ikut-awasi-tanah-negeri), [RDTR terintegrasi OSS (InfoPublik)](https://infopublik.id/kategori/nasional-ekonomi-bisnis/988533/atrbpn-gandeng-perguruan-tinggi-percepat-penyusunan-rdtr-target-1703-rdtr-hingga-2028)
- KDB/KLB/KDH/GSB: [PP 16/2021](https://jdih.pkp.go.id/produk-hukum/file/pp-nomor-16-tahun-2021-tanpa-lampiran.pdf), [Pergub DKI 20/2024 Tata Bangunan](https://dcktrp.jakarta.go.id/website-admin/storage/peraturan/PERGUB%20No.%2020%20Tahun%202024%20tentang%20Ketentuan%20Tata%20Bangunan.pdf)
- Ukuran kavling: [Kepmen PKP 2026](https://jdih.pkp.go.id/produk-hukum/file/2026kptsmpkp1722_1786327915.pdf), [Medcom — ukuran kavling](https://www.medcom.id/properti/news-properti/GbmDpJON-1-kavling-tanah-berapa-meter-ini-panduan-ukurannya-sebelum-beli-rumah), [Katadata — standar rumah subsidi](https://katadata.co.id/amp/infografik/68632b693c334/infografik-standar-rumah-subsidi-dipersempit/)
- Orientasi tropis: [SIAR UMS](https://proceedings.ums.ac.id/siar/article/download/7409/6753/14157), [Trisakti — orientasi rusunawa Tambora](https://e-journal.trisakti.ac.id/index.php/semnas/article/view/2161), [USK RAUT](https://jurnal.usk.ac.id/raut/article/download/20698/13771), [UPI JAZ](https://ejournal.upi.edu/index.php/jaz/article/download/45690/19794)

Banyak sumber hanya terbaca sebagai cuplikan hasil pencarian. Lisensi (Esri, Open-Meteo historis) dan angka aturan (SNI, Kepmen kavling) **wajib dicek ke halaman resminya** sebelum dipakai di luar prototype.

## Riwayat revisi

| Versi | Tanggal | Perubahan |
| --- | --- | --- |
| v1.0 | 2026-12-09 | Draft riset pertama tahap 2 (lokasi dan tapak). |
| v1.0 (catatan) | 2026-12-09 | Keputusan owner: OSM tanpa satelit, asumsi KDB 60%/GSB 3 m, tanpa GPS, risiko bencana masuk. Ditambah §4.3 risiko bencana berlapis. |
