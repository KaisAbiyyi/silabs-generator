# WP0 · Riset Tahap 1 Onboarding — Profil Penghuni dan Gaya Hidup

| Item | Nilai |
| --- | --- |
| ID | SIB-EXP-ONBOARD-001 · WP0 (bagian A: tahap 1) |
| Versi | v1.0 |
| Tanggal | 2026-12-09 (Asia/Jakarta) |
| Penulis | Claude Opus 5.5 (`claude-opus-5-5`), diminta langsung oleh owner |
| Status | **DRAFT riset — menunggu review owner (gate WP0)**. Bukan MASTER IMPLEMENTATION PLAN; belum ada kode. |
| Cakupan | Tahap 1 onboarding: menggali kebutuhan, kebiasaan, dan rasa ruang calon penghuni. Tahap lokasi dan program ruang dibahas terpisah di WP0 bagian B dan C. |
| Konteks | Prototype lokal (boleh internet), data dummy, agent-agnostic: Claude Code, Codex, dan Antigravity prioritas utama; penyedia lain dan endpoint API sendiri prioritas rendah. |

---

## 1. Ringkasan

1. **"Psikologi" di sini artinya preferensi ruang dan gaya hidup, bukan tes kepribadian.** SRS SILABS (AB-13, §2.9) melarang wawancara menilai atau mendiagnosis kepribadian maupun kondisi psikologis. Dasar ilmiahnya diambil dari psikologi lingkungan (privasi, teritori, prospek-perlindungan, restorasi), bukan psikometri.
2. **Kerangka utamanya architectural programming Peña** (*Problem Seeking*): tujuan → fakta → konsep → kebutuhan → rumusan masalah, ditimbang dari fungsi, bentuk, ekonomi, dan waktu. Setiap pertanyaan dipetakan ke salah satu langkah itu, jadi tidak ada pertanyaan yang tidak terpakai saat desain.
3. **Bentuknya kartu visual, penggeser, dan pilihan, bukan formulir esai.** Target jalur cepat 12 layar (sekitar 4 menit), jalur lengkap 19 layar (di bawah 7 menit). Pertanyaan terbuka hanya satu, opsional, dan ditaruh di akhir. Semua bisa dilewati.
4. **Hasilnya bukan cuma jawaban, tapi "sinyal desain" yang bisa dibaca agent**, misalnya gradien privasi, mode dapur, atau kebutuhan kamar lantai dasar. Setiap sinyal ditandai sebagai *tafsiran* yang bisa dikoreksi pengguna (KF-E-05).
5. **Urutan ditetapkan: profil → lokasi → program ruang.** Keputusan owner 2026-12-09: SRS versi sekarang tidak lagi mengikat urutan ini, dan **SRS akan diperbarui** mengikuti keputusan ini. Daftar perubahan SRS yang dibutuhkan ada di §9a. Prinsip SRS lain (bukan tes kepribadian, semua bisa dilewati, ringkasan dikonfirmasi dulu) tetap dipakai.

---

## 2. Temuan dari repositori dan dokumen proyek

| Sumber | Temuan | Dampak |
| --- | --- | --- |
| `capstone-project (silabs)/03_SRS_SILABS.docx` §2.6, KF-E-01…05 | Wawancara 3 tahap sudah diwajibkan: tapak, program ruang, suasana dan kebiasaan. Persetujuan dulu (KF-E-01), semua pertanyaan bisa dilewati (KF-E-04), ringkasan harus dikonfirmasi sebelum agent bekerja (KF-E-05). | Rancangan ini **mengisi** KF-E-04 dan sebagian KF-E-01/05, bukan membuat kebutuhan baru. |
| SRS AB-11, AB-13, §2.9 | Data pribadi hanya dengan persetujuan dan bisa dihapus. Wawancara bukan diagnosis psikologis. | Batas etis untuk semua pertanyaan di §5. |
| SRS PR-1, §9.3 | Ukuran keberhasilan: penghuni menandai tiap butir ringkasan "benar / perlu dibetulkan / salah"; target ≥ 90% benar (Charter). | Setiap sinyal desain harus bisa ditampilkan sebagai butir ringkasan yang bisa dinilai. |
| Charter SILABS | SILABS Generator = produk tahap Experimental. Pilot 5–8 calon penghuni, 2 arsitek. | Repo `KaisAbiyyi/silabs-generator` adalah rumah onboarding ini. **Repo GitHub-nya masih kosong** (dicek 9 Des). |
| Builder `docs/BMB-032-GENERATOR-HANDOFF.md`, `schemas/generator-handoff-v1.schema.json` | Kontrak handoff generator → Builder sudah ada: `survey-v1` (kamar 0–6, kamar mandi 0–4, ukuran compact/standard), `form-v1`, `room-brief-v1` (1–12 ruang). Bentuknya *usulan*, adopsi oleh generator NOT_RUN. | Tahap 1 **tidak** menggantikan kontrak ini. Profil penghuni menjadi masukan baru di depannya; tahap 3 nanti tetap berakhir di `room-brief`. |

---

## 3. Kenapa profil penghuni duluan (urutan baru)

| Pertimbangan | Bukti | Kesimpulan |
| --- | --- | --- |
| Pembuka yang ringan menaikkan penyelesaian | Data SurveyMonkey: survei yang dibuka dengan pilihan ganda sederhana rata-rata selesai 89%, dibuka dengan kotak isian bebas 83%. | Pertanyaan "siapa yang tinggal" dan "rumah ini terasa…" lebih ringan daripada menggambar batas lahan. |
| Peña: tujuan sebelum fakta | Langkah pertama programming adalah menetapkan tujuan, baru mengumpulkan fakta (termasuk tapak). | Tujuan dan nilai penghuni memberi konteks saat membaca tapak. |
| Tahap 3 butuh data penghuni | Batas realistis jumlah kamar bergantung pada jumlah dan usia penghuni (dan luas lahan dari tahap 2). | Profil → lokasi → program ruang adalah urutan dependensi yang wajar. |
| Status SRS | Owner 2026-12-09: urutan baru ditetapkan; SRS akan diperbarui mengikutinya. | Urutan baru **ditetapkan**; revisi SRS menyusul (§9a). |

Konsekuensi teknis: SRS meminta suasana **per ruang** (KF-E-04), padahal ruang baru dipilih di tahap 3. Solusinya, tahap 1 menggali suasana **tingkat rumah**, dan suasana per ruang muncul sebagai chip opsional di dalam pemilih ruang tahap 3.

---

## 4. Landasan riset

### 4.1 Architectural programming (Peña dan Parshall)
- Lima langkah: tujuan, fakta, konsep, kebutuhan, rumusan masalah. Empat pertimbangan: fungsi, bentuk, ekonomi, waktu (masa lalu, kini, depan).
- "Konsep" di sini berarti **strategi operasional** (misalnya "ruang keluarga sebagai pusat"), bukan bentuk fisik. Ini cocok untuk agent: tahap 1 menghasilkan konsep, agent yang menerjemahkannya jadi denah.
- Implikasi: setiap pertanyaan diberi label langkah Peña dan pertimbangannya (lihat kolom "Peña" di §5).

### 4.2 Praktik briefing arsitek rumah tinggal
- Kuesioner arsitek dan template profesional (Houzz Pro, ArchiPro, Jotform pre-design) konsisten menggali: komposisi dan usia penghuni, rencana perubahan rumah tangga, ritme harian, siapa yang memasak, pola makan, kerja dari rumah, menerima tamu, kepekaan terhadap bising dan privasi, serta ruang yang paling sering dipakai.
- Pelajaran utama: ritme dan ritual harian lebih menentukan desain daripada finishing, dan ada jarak antara gaya hidup ideal dan kenyataan. Pertanyaan harus menanyakan **kebiasaan nyata**, bukan aspirasi saja.

### 4.3 Psikologi lingkungan
- **Teori regulasi privasi (Altman, 1975):** privasi adalah proses dinamis mengatur kontak dengan orang lain menuju tingkat optimal; lingkungan binaan adalah alat pengaturnya; teritori dan rasa sesak terkait kendali atas kontak sosial. → Pertanyaan gradien privasi dan cara menerima tamu.
- **Intimacy Gradient (Alexander, *A Pattern Language*, pola 127):** ruang diurutkan dari publik ke privat (gerbang → teras → ruang tamu → ruang bersama → dapur → kamar). → Sinyal `privacyGradient` langsung bisa dipakai agent untuk zonasi publik/privat/servis.
- **Prospek-perlindungan (Appleton):** bukti empiris campuran. Meta-analisis Dosen dan Ostwald (2016) menemukan dukungan untuk *prospek* di studi interior, tapi netral untuk *perlindungan*. → Dipakai **hanya** sebagai pasangan gambar preferensi ("terang-lapang" vs "teduh-akrab"), bukan sebagai aturan desain.
- **Restorasi perhatian (Kaplan):** pemandangan alami dari jendela rumah berhubungan dengan kesejahteraan penghuni; pemandangan bangunan memengaruhi kepuasan tapi tidak kesejahteraan. → Pertanyaan pemandangan dan taman diberi bobot.

### 4.4 Mengukur "suasana"
- **Semantic differential (Osgood):** pasangan kata berlawanan pada skala 5 atau 7 titik. Studi interior memakainya untuk lapang–sempit, terbuka–tertutup, tenang–ramai. → Dipakai untuk 3 penggeser suasana (§5 modul E).
- **Visual preference survey (Nelessen; Sanoff, *Visual Research Methods in Design*):** responden memilih atau menilai gambar. Kritiknya, hasil bisa bias kalau gambarnya tidak dikontrol. → Pasangan gambar harus dibuat **seragam** (sudut kamera, cahaya, dan kualitas render sama; hanya satu variabel yang berbeda). Gambar paling aman dirender dari Sibambo Editor sendiri.
- **Pengumpulan gaya lewat gambar dalam UX produk:** Stitch Fix menemukan grid dua kolom lebih disukai daripada satu kolom saat menampilkan banyak gambar gaya. → Kartu gambar dalam grid dua kolom; hindari pola swipe.

### 4.5 Konteks rumah tinggal Indonesia
- **Ruang tamu** lahir dari budaya silaturahmi, tetapi sebagian pengembang mulai menghilangkannya karena perilaku sosial berubah. → Jangan anggap ruang tamu formal pasti ada; tanyakan.
- **Multigenerasi** mencerminkan nilai kolektivisme dan menuntut privasi antar-generasi. → Tanyakan rencana orang tua ikut tinggal.
- **Dapur bersih/kotor:** dapur kotor di belakang atau samping dekat servis, dapur bersih dekat ruang makan atau keluarga; dua dapur bukan kewajiban untuk lahan kecil. → Pertanyaan gaya memasak menentukan `kitchenMode`.
- **Rumah tumbuh:** rumah dibangun bertahap sesuai pertumbuhan keluarga dan kemampuan finansial, horizontal di lahan luas atau vertikal di lahan sempit. → Pertanyaan rencana 5–10 tahun.
- **Ruang tamu atau keluarga dipakai untuk usaha** (studi rumah subsidi tipe 30) mengganggu privasi. → Tanyakan usaha di rumah secara eksplisit.
- **Iklim tropis lembap:** ventilasi silang terbukti efektif untuk kenyamanan termal rumah berventilasi alami. → Pertanyaan preferensi angin alami vs AC dipakai agent untuk orientasi bukaan (dikombinasikan dengan data tapak tahap 2).
- **Ruang ibadah:** cukup tanyakan kebutuhan ruangnya, **jangan tanyakan agama**. Agama adalah data pribadi (UU PDP Pasal 4 ayat 3) dan tidak dibutuhkan untuk desain.

### 4.6 UX kuesioner
- **Panjang:** penyelesaian turun paling tajam sampai sekitar 15 pertanyaan pertama; survei yang lebih dari 7–8 menit kehilangan 5–20% penyelesaian; 10 pertanyaan terbuka menurunkan penyelesaian sekitar 10 poin dibanding 1 (semua data internal SurveyMonkey).
- **Wizard dan progressive disclosure (NN/g, design system Visa, USWDS):** tampilkan hanya yang dibutuhkan per langkah; wizard cocok untuk alur ≥ 4 langkah; jangan menumpuk percabangan rumit di dalam wizard.
- **Chatbot vs formulir:** Xiao dkk. (2020) menemukan chatbot memberi jawaban terbuka yang lebih berkualitas, tetapi replikasi KU Leuven tidak menemukan keunggulan. → **Keputusan:** tahap 1 memakai **wizard visual terstruktur**, bukan chat bebas. Agent baru masuk setelah ringkasan dikonfirmasi. Alasannya: hasilnya deterministik, mudah diuji, dan agent-agnostic.

---

## 5. Rancangan pertanyaan Tahap 1 — "Cerita Rumahmu"

Aturan untuk semua layar:
- Setiap layar punya tautan **"Kenapa kami tanya ini?"** dan tombol **Lewati**.
- Jawaban yang dilewati disimpan sebagai `skipped`, **tidak pernah** diisi default diam-diam (sejalan dengan SRS AB-12: isian tidak diketahui ≠ memenuhi).
- Layar bertanda **Inti** masuk jalur cepat (8 layar). Sisanya hanya muncul di jalur lengkap ("Ceritakan lebih banyak").
- Butir yang menyentuh data spesifik UU PDP (kesehatan, anak, keuangan) diberi label **Sensitif** dan selalu opsional.

Kolom Peña: T = tujuan, F = fakta, K = konsep, B = kebutuhan. Fungsi/Bentuk/Ekonomi/Waktu ditulis singkat.

### Modul A · Pembuka

| # | Layar | Bentuk | Pilihan | Peña | Sinyal desain | Inti |
| --- | --- | --- | --- | --- | --- | --- |
| A1 | "Rumah ini untuk siapa dan untuk apa?" | Kartu pilih satu | Rumah pertama keluarga · Pindah ke rumah lebih besar · Rumah masa pensiun · Rumah untuk orang tua · Disewakan/investasi | T · Fungsi | `projectGoal` | ✓ |
| A2 | "Rumah impianmu terasa…" | Chip, pilih maks. 3 | Tenang · Hangat · Terang · Lapang · Hijau · Rapi · Ramai · Privat · Sejuk | T · Bentuk | `atmosphereWords[]` | ✓ |

### Modul B · Penghuni

| # | Layar | Bentuk | Pilihan | Peña | Sinyal desain | Inti |
| --- | --- | --- | --- | --- | --- | --- |
| B1 | "Siapa saja yang akan tinggal?" | Stepper per kelompok | Dewasa · Anak balita · Anak usia sekolah · Remaja · Lansia · Asisten rumah tangga (menginap) · Hewan peliharaan (ya/tidak) | F · Fungsi | `household{}` → masukan batas kamar di tahap 3 | ✓ |
| B2 | "5–10 tahun lagi, apa yang mungkin berubah?" | Chip, pilih banyak | Tambah anak · Orang tua ikut tinggal · Anak mulai mandiri · Mulai kerja dari rumah · Buka usaha di rumah · Tidak ada perubahan | F · Waktu | `futureChanges[]` → `growthStrategy` (rumah tumbuh horizontal/vertikal) | ✓ |
| B3 | "Ada yang kesulitan naik tangga atau butuh akses tanpa undakan?" **Sensitif** | Ya / Tidak / Lewati | — | B · Fungsi | `stepFreeNeed` → kamar dan kamar mandi di lantai dasar (**batasan wajib** jika Ya) | |

Catatan: B1 hanya menyimpan **jumlah per kelompok usia**, bukan nama atau tanggal lahir (minimisasi data anak).

### Modul C · Ritme harian

| # | Layar | Bentuk | Pilihan | Peña | Sinyal desain | Inti |
| --- | --- | --- | --- | --- | --- | --- |
| C1 | "Siang hari di hari kerja, rumah biasanya…" | Kartu pilih satu | Kosong · Ada yang di rumah · Ada yang kerja/belajar dari rumah setiap hari | F · Fungsi | `daytimeOccupancy`, kebutuhan ruang kerja | ✓ |
| C2 | "Bagaimana kebiasaan memasak?" | Kartu bergambar | Jarang, lebih sering beli · Masak sederhana · Sering masak besar (bumbu, gorengan, banyak asap) | F · Fungsi | `kitchenMode`: `compact` / `single` / `wet+dry` | ✓ |
| C3 | "Keluarga biasa makan di mana?" | Kartu bergambar | Meja makan · Lesehan · Depan TV · Tidak tentu | F · Fungsi | `diningMode` | |
| C4 | "Di mana keluarga paling sering berkumpul?" | Kartu bergambar | Ruang keluarga/TV · Dapur dan meja makan · Teras atau taman · Masing-masing di kamar | K · Fungsi | `socialHeart` → ruang pusat denah | ✓ |

### Modul D · Tamu dan privasi (Altman, Intimacy Gradient)

| # | Layar | Bentuk | Pilihan | Peña | Sinyal desain | Inti |
| --- | --- | --- | --- | --- | --- | --- |
| D1 | "Seberapa sering rumah menerima tamu?" | Matriks kecil (jenis × frekuensi) | Tamu formal/kerja · Kerabat menginap · Kumpul besar (arisan, pengajian, Lebaran) × Jarang / Sebulan sekali / Tiap minggu | F · Fungsi | `hostingProfile` → ruang tamu formal, kamar tamu, ruang yang bisa dibuka menyatu | ✓ |
| D2 | "Tamu sebaiknya…" | Penggeser 5 titik | *cukup di ruang depan* ↔ *boleh masuk ke ruang keluarga* | K · Fungsi | `privacyGradient` (0–1) → zonasi publik/privat | ✓ |
| D3 | "Ruang bersama lebih suka…" | Penggeser 5 titik | *menyatu terbuka* ↔ *tertutup per fungsi* | K · Bentuk | `openness` | |
| D4 | "Siapa yang butuh tenang?" | Chip | Yang kerja dari rumah · Anak belajar · Tidur siang (bayi/lansia) · Tidak ada | B · Fungsi | `quietZones[]` → jarak dari ruang ramai | |

### Modul E · Rasa ruang (semantic differential dan preferensi visual)

| # | Layar | Bentuk | Pilihan | Peña | Sinyal desain | Inti |
| --- | --- | --- | --- | --- | --- | --- |
| E1 | "Pilih yang lebih kamu suka" (3 pasang) | Pasangan gambar, grid 2 kolom | (1) terang-lapang vs teduh-akrab · (2) banyak bukaan ke taman vs dinding solid lebih privat · (3) plafon tinggi vs plafon rendah akrab | K · Bentuk | `prospectVsRefuge`, `openingPreference`, `ceilingPreference` | ✓ (pasangan 1) |
| E2 | "Untuk sejuk, kamu lebih mengandalkan…" | Penggeser | *angin alami* ↔ *AC* | K · Bentuk/Ekonomi | `coolingPreference` → prioritas ventilasi silang | |
| E3 | "Yang ingin terlihat dari jendela utama…" | Kartu | Taman/tanaman · Jalan/aktivitas luar · Tidak penting, yang penting privat | K · Bentuk | `viewPreference` (Kaplan) | |

### Modul F · Kebutuhan khusus dan prioritas

| # | Layar | Bentuk | Pilihan | Peña | Sinyal desain | Inti |
| --- | --- | --- | --- | --- | --- | --- |
| F1 | "Ruang khusus yang dibutuhkan" | Chip, pilih banyak | Ruang ibadah · Area jemur · Gudang · Ruang usaha/toko · Ruang hobi · Kamar tamu · Kamar ART · Parkir motor · Parkir mobil | B · Fungsi | `specialSpaces[]` → kandidat yang **sudah tercentang** di katalog tahap 3 | ✓ |
| F2 | "Bagikan 10 koin ke yang paling penting" | Alokasi poin | Kamar tidur luas · Ruang keluarga luas · Dapur nyaman · Taman/hijau · Parkir · Ruang kerja | T · Ekonomi | `priorities{}` → bobot trade-off agent | ✓ |
| F3 | "Ada cerita dari rumah lama yang ingin dibawa atau dihindari?" | Teks bebas, opsional, paling akhir | — | T · Waktu | `narrative` (ditandai teks bebas pengguna, tidak ditafsirkan otomatis) | |

**Total:** jalur cepat 12 layar inti (A1, A2, B1, B2, C1, C2, C4, D1, D2, E1 pasangan 1, F1, F2), jalur lengkap 19 layar (E1 dihitung satu layar berisi tiga pasang). Jalur cepat sengaja di bawah sekitar 15 pertanyaan, titik penyelesaian survei mulai turun tajam. Jalur lengkap melewatinya, tapi hanya dibuka pengguna yang memilih "Ceritakan lebih banyak". Target waktu: jalur cepat ≤ 4 menit, jalur lengkap ≤ 7 menit. **Belum terukur** (lihat §8).

**Yang sengaja tidak ditanyakan:** nama, umur persis, agama, penghasilan, kondisi kesehatan selain kebutuhan akses tanpa undakan, tes kepribadian, dan anggaran rupiah. Anggaran ditangani di tahap 3 lewat luas, bukan uang.

---

## 6. Keluaran untuk agent — `occupant-profile-v1` (sketsa)

```json
{
  "schemaVersion": "occupant-profile-v1",
  "profileId": "demo-keluarga-muda",
  "dataClass": "dummy",
  "answers": {
    "projectGoal": {"value": "first-family-home", "status": "answered"},
    "household": {"value": {"adults": 2, "toddlers": 1, "schoolAge": 1, "teens": 0, "elderly": 0, "liveInHelper": 0, "pets": false}, "status": "answered"},
    "stepFreeNeed": {"status": "skipped"}
  },
  "signals": [
    {"id": "kitchenMode", "value": "wet+dry", "from": ["C2"], "kind": "preference", "interpretation": true,
     "summaryText": "Kamu sering masak besar, jadi kami usulkan dapur kotor terpisah dari dapur bersih."},
    {"id": "groundFloorBedroom", "value": true, "from": ["B3"], "kind": "hard-constraint", "interpretation": false}
  ],
  "provenance": {"tool": "silabs-generator onboarding", "version": "0.1.0", "completedAt": "2026-12-09T10:00:00+07:00"}
}
```

Aturan yang perlu dikunci di plan:
1. `status` setiap jawaban: `answered` / `skipped` / `unknown`. Agent **tidak boleh** memperlakukan `skipped` sebagai default.
2. `kind`: `hard-constraint` hanya untuk kebutuhan yang dinyatakan pengguna sebagai wajib (saat ini cuma B3). Sisanya `preference` (SRS KF-E-07: wajib terpisah dari preferensi).
3. `interpretation: true` berarti sinyal itu tafsiran sistem. `summaryText` ditampilkan di layar ringkasan untuk dinilai "benar / perlu dibetulkan / salah" (PR-1).
4. Profil ini dibaca agent lewat tool MCP baca-saja yang sama untuk semua client. Formatnya JSON netral, tanpa prompt khusus satu penyedia.
5. Tahap 3 memakai `household`, `futureChanges`, dan `specialSpaces` sebagai **saran awal**, lalu tetap berakhir di `room-brief-v1` (BMB-032).

---

## 7. Persona dummy untuk prototype dan uji

| ID | Persona | Fokus uji |
| --- | --- | --- |
| `demo-keluarga-muda` | 2 dewasa, 1 balita, 1 anak sekolah, satu orang WFH tiap hari, sering masak, jarang tamu formal | Ruang kerja, `wet+dry`, rencana rumah tumbuh |
| `demo-multigenerasi` | 2 dewasa, 2 remaja, 1 lansia butuh akses tanpa undakan, sering kumpul keluarga besar | Batasan wajib kamar lantai dasar, privasi antar-generasi, ruang yang bisa dibuka menyatu |
| `demo-pensiun` | 2 lansia, kerabat sering menginap, suka taman dan angin alami | Kamar tamu, ventilasi silang, pemandangan taman |
| `demo-usaha-rumah` | 1 dewasa lajang, usaha toko di rumah, jarang masak | Pemisahan zona usaha dan privat |
| `demo-lewati-semua` | Semua pertanyaan dilewati | Tidak ada default diam-diam; ringkasan menampilkan "belum diketahui" |

Semua persona fiktif dan diberi `dataClass: "dummy"`.

---

## 8. Yang belum terbukti dan harus diuji

| Klaim | Status | Cara membuktikan |
| --- | --- | --- |
| Jalur cepat selesai ≤ 4 menit, jalur lengkap ≤ 7 menit | **NOT_RUN** | Uji owner dengan stopwatch pada prototype; catat per layar. |
| Sinyal desain dinilai "benar" ≥ 90% (PR-1) | **NOT_RUN** | Pilot 5–8 orang (SRS §9.2). Untuk prototype dummy cukup uji owner. |
| Pasangan gambar E1 tidak bias | **NOT_RUN** | Gambar dirender dari Editor dengan kamera dan cahaya identik; review arsitek mitra. |
| Pilihan kartu sesuai kebiasaan Indonesia | **Sebagian** | Daftar diambil dari jurnal dan artikel Indonesia (§4.5); perlu validasi 2 arsitek mitra. |
| Angka SurveyMonkey berlaku untuk wizard visual | **Asumsi** | Data internal satu vendor, bukan studi independen. Dipakai hanya sebagai patokan awal. |

---

## 9. Keputusan yang dibutuhkan dari owner

1. ~~Urutan tahap~~ — **diputuskan 2026-12-09:** profil → lokasi → program ruang; SRS akan diperbarui (§9a).
2. **Jumlah layar inti:** setujui 12 layar jalur cepat, atau pangkas lagi (kandidat pangkas: A2, D2, E1).
3. **Pertanyaan B3 (akses tanpa undakan):** tetap ada sebagai satu-satunya pertanyaan sensitif, atau dipindah ke tahap 3.
4. **Gambar E1:** dirender dari Sibambo Editor (konsisten, bebas lisensi) atau pakai foto stok berlisensi.
5. **Tempat file:** dokumen ini sementara disimpan di `docs/research/` workspace (lokal). Setelah disetujui, pindahkan ke repo `silabs-generator` yang masih kosong.

## 9a. Perubahan SRS yang dibutuhkan (masukan untuk revisi SRS)

| Bagian SRS sekarang | Usulan revisi |
| --- | --- |
| §2.6 dan KF-E-02 "Tahap 1: tapak/lokasi" | Jadi **Tahap 2: lokasi dan tapak**. Isinya tetap (pin peta, batas/dimensi lahan, arah utara, KDB/KLB/GSB, "tidak diketahui"). |
| KF-E-03 "Tahap 2: program ruang" | Jadi **Tahap 3: program ruang**, ditambah: saran awal ruang dari profil penghuni tahap 1, dan batas jumlah ruang yang realistis. |
| KF-E-04 "Tahap 3: suasana ruang dan kebiasaan" | Jadi **Tahap 1: profil penghuni dan gaya hidup** (suasana tingkat rumah, kebiasaan, penghuni). Suasana **per ruang** pindah sebagai isian opsional di dalam tahap 3. |
| KF-E-05 ringkasan kebutuhan | Tambah: sinyal desain dari tahap 1 ditampilkan sebagai butir yang bisa dinilai "benar / perlu dibetulkan / salah". |
| Bagian baru | Kontrak keluaran `occupant-profile-v1` (§6) dan aturan `skipped` ≠ default. |
| Bagian baru | Agent-agnostic: Claude Code, Codex, Antigravity prioritas; penyedia lain dan endpoint sendiri prioritas rendah. Demo lokal boleh memakai internet; data prototype dummy. |
| AB-13, AB-11 | **Tidak berubah**: tetap bukan tes kepribadian; persetujuan dan hapus data tetap berlaku. |

---

## 10. Sumber

Proyek:
- `D:\projects\sibambo\capstone-project (silabs)\03_SRS_SILABS.docx`, `02_Project_Charter_SILABS.docx`
- `sibambo-bomc-builder/docs/BMB-032-GENERATOR-HANDOFF.md`, `schemas/generator-handoff-v1.schema.json`

Eksternal:
- Peña dan Parshall, *Problem Seeking* — ringkasan langkah dan pertimbangan: [open-exam-prep](https://open-exam-prep.com/study-guides/are-pa/ch10-programming-methodology/problem-seeking-process), [Studio Matrx](https://www.studiomatrx.org/students/architectural-design-4/architectural-programming), [NCIDQ data gathering](https://open-exam-prep.com/study-guides/ncidq-idfx/programming/programming-data-gathering)
- Briefing arsitek: [ArchiPro — how architects design for how you actually live](https://archipro.com.au/article/how-architects-design-for-how-you-actually-live-archipro), [ArchiPro — design brief](https://archipro.com.au/article/your-dream-home-and-the-art-of-giving-your-architect-a-great-design-brief-ashley-oneill-architects), [Houzz Pro — new client questionnaires](https://www.houzz.ie/pro-learn/blog/new-client-questionnaires), [Jotform pre-design questionnaire](https://form.jotform.com/243257844477165), [Studio Matrx — client brief India](https://www.studiomatrx.org/guides/client-brief-to-concept-india)
- Privasi Altman: [Privacy regulation theory](https://en.wikipedia.org/wiki/Privacy_regulation_theory), [Housing privacy review (Springer 2022)](https://link.springer.com/content/pdf/10.1007/s10901-022-09939-z.pdf)
- Prospek-perlindungan: [Dosen dan Ostwald 2016](https://link.springer.com/article/10.1186/s40410-016-0033-1)
- Restorasi Kaplan: [APA Monitor](https://www.apa.org/monitor/apr01/greengood), [Kaplan — view from the window (Environment and Behavior)](https://journals.sagepub.com/doi/10.1177/00139160121973115)
- Semantic differential interior: [METU](https://open.metu.edu.tr/bitstream/handle/11511/51204/127-142.pdf), [IDA Journal 2023](https://doaj.org/article/59b7f54b97634259af828e28583de4dc), [PMC tabel deskriptor](https://pmc.ncbi.nlm.nih.gov/articles/PMC9487714/table/tab1)
- Preferensi visual: [Visual preference survey](https://en.wikipedia.org/wiki/Visual_preference_survey), [Sanoff — Visual Research Methods in Design](https://www.perlego.com/book/1640600/visual-research-methods-in-design-routledge-revivals-pdf), [Stitch Fix — style preferences at sign-up](https://multithreaded.stitchfix.com/blog/2016/11/30/us-design-capture-style-preferences-during-sign-up/)
- Pattern Language: [Intimacy Gradient](https://medium.com/to-program-is-to-create/intimacy-gradient-6209c706253b), [patternlanguage.com summary](https://www.patternlanguage.com/apl/aplsummary.htm)
- Rumah Indonesia: [Arsitekta — ruang tamu](https://jurnal.tau.ac.id/index.php/arsitekta/article/download/309/261), [ITS — hunian multigenerasi](https://repository.its.ac.id/78090/1/08111850010005-Master_Thesis.pdf), [ARCADE — teritori rumah subsidi](https://garuda.kemdiktisaintek.go.id/documents/detail/2252066), [SIAR — rumah dua unit](https://proceedings.ums.ac.id/siar/article/download/7422/6766/14184), [Medcom — dapur bersih dan kotor](https://www.medcom.id/properti/tips-properti/ybDYXWXk-perbedaan-dapur-bersih-dan-kotor), [Detik — posisi dapur](https://www.detik.com/properti/arsitektur/d-8129049/arsitek-anjurkan-posisi-dapur-dekat-ruang-keluarga-ini-alasannya), [UNDIP Modul — rumah tumbuh](https://ejournal.undip.ac.id/index.php/modul/article/download/10778/8552), [Kompas — rumah tumbuh](https://lestari.kompas.com/read/2023/04/03/170000186/rumah-tumbuh-konsep-arsitektur-hunian-berkelanjutan)
- Iklim tropis: [Kyushu — naturally ventilated houses](https://catalog.lib.kyushu-u.ac.jp/opac_download_md/6788786/42_p045.pdf), [core.ac.uk — ventilated house tropis](https://core.ac.uk/download/79625166.pdf)
- UU PDP: [pasal.id — Pasal 4](https://pasal.id/peraturan/uu/uu-no-27-tahun-2022/pasal-4), [Hukumonline — data spesifik vs umum](https://www.hukumonline.com/berita/a/perbedaan-jenis-data-spesifik-vs-umum-dalam-uu-pelindungan-data-pribadi-lt633f548091bfe), [JDIH Komdigi](https://jdih.komdigi.go.id/produk_hukum/view/id/832/t/undangundang%2Bnomor%2B27%2Btahun%2B2022)
- UX survei dan wizard: [SurveyMonkey — questions vs completion](https://www.surveymonkey.com/curiosity/survey_questions_and_completion_rates/), [SurveyMonkey — completion tips](https://www.surveymonkey.com/learn/survey-best-practices/tips-increasing-survey-completion-rates/), [SurveyMonkey — completion times](https://surveymonkey.com/curiosity/survey_completion_times), [NN/g — progressive disclosure](https://nngroup.com/articles/progressive-disclosure/), [NN/g — cognitive load](https://nngroup.com/articles/4-principles-reduce-cognitive-load), [Visa — wizard](https://design.visa.com/patterns/wizard/usage/), [USWDS — complex form](https://designsystem.digital.gov/patterns/complete-a-complex-form/progress-easily/)
- Chatbot vs survei: [Xiao dkk. 2020](https://arxiv.org/pdf/1905.10700), [KU Leuven](https://lirias.kuleuven.be/retrieve/697279)

Banyak sumber di atas hanya terbaca sebagai abstrak, ringkasan, atau cuplikan hasil pencarian, bukan teks lengkap. Angka dan kesimpulan yang dipakai untuk keputusan desain sebaiknya dicek ke sumber primer sebelum masuk laporan akademik.

## Riwayat revisi

| Versi | Tanggal | Perubahan |
| --- | --- | --- |
| v1.0 | 2026-12-09 | Draft riset pertama tahap 1 (profil penghuni). |
| v1.0 (catatan) | 2026-12-09 | Keputusan owner: urutan profil → lokasi → program ruang ditetapkan; SRS akan diperbarui mengikutinya. Ditambah §9a (daftar perubahan SRS). Isi riset lain tidak berubah. |
