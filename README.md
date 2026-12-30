# silabs-generator — Onboarding SILABS (prototype lokal)

Aplikasi web lokal yang menanyakan cerita rumah impianmu dalam tiga tahap, lalu menyimpan jawabannya sebagai **brief** (file JSON) di komputer ini. Agent desain (Claude Code, Codex, Antigravity) membaca brief itu lewat tool MCP `read_brief` setelah kamu menekan **Mulai desain** dan memilih agent.

> **Batas yang jujur.** Ini prototype dengan **data contoh** (`dataClass: "dummy"`). Claude Code atau Antigravity menjalankan desain di terminalnya sendiri setelah kamu memilihnya di **Mulai desain**. Peta memakai tile OpenStreetMap; pencarian lokasi, data sekitar, iklim, ketinggian, dan risiko diambil oleh server lokal (bukan browser). Batas lahan yang digambar **bukan batas kavling resmi**, dan angka risiko bersifat **indikatif, bukan kajian risiko resmi**.

## 1. Menyalakan

Butuh [Bun](https://bun.sh) 1.4+ dan internet (untuk tile peta dan data lokasi).

```powershell
cd D:\projects\sibambo\silabs-generator
bun install
bun run dev
```

Buka `http://127.0.0.1:5176`.

Untuk memakai Execute di Windows, pasang [Claude Code](https://claude.com/claude-code) atau [Antigravity](https://antigravity.google) (perintah `agy`), lalu buka **Siapkan agent dan Editor** di beranda dan pilih agent-nya. Jika perlu, tekan **Login** dan **Nyalakan Editor**, lalu **Periksa lagi**. Aplikasi memeriksa agent yang dipilih, login, port relay dan Editor, serta kecocokan folder brief di konfigurasi MCP (`.mcp.json` untuk Claude Code, `.agents\mcp_config.json` untuk Antigravity, keduanya di folder playground).

Untuk menjalankan launcher secara manual, arahkan ke folder brief yang dipakai aplikasi (lihat juga `sibambo-editor/tooling/local-demo/README.md` §2a):

```powershell
cd D:\projects\sibambo\sibambo-editor
node tooling/local-demo/launch.mjs --brief-root "D:\projects\sibambo\outputs\silabs-briefs"
```

Jika checkout berupa worktree atau repo tidak berdampingan, atur `SILABS_EDITOR_ROOT` dan `SILABS_PLAYGROUND` ke folder Editor dan playground yang dipakai launcher sebelum menjalankan SILABS.

## 2. Tiga tahap

1. **Cerita Rumahmu** — siapa yang tinggal, kebiasaan, suasana, prioritas. Jalur cepat ±12 layar; "Ceritakan lebih banyak" membuka sisa pertanyaan. Semua pertanyaan boleh dilewati; jawaban yang dilewati disimpan sebagai `skipped`, tidak diisi tebakan.
2. **Di Mana Rumahmu?** — cari tempat (tekan **Enter**; tidak ada pencarian saat mengetik), taruh pin, gambar lahan atau isi ukuran, tandai sisi jalan, isi KDB/GSB (atau **Tidak tahu** → asumsi KDB 60 %, GSB depan 3 m). Tidak ada tombol GPS dan tidak ada citra satelit. Tahap ini bisa dilewati seluruhnya.
3. **Ruang Apa Saja?** — daftar ruang usulan dengan ukuran S/M/L (*usulan*, boleh diubah), anggaran luas terhadap lahan, peringatan, dan hubungan antar-ruang.

Lalu **Ringkasan**: tandai sembilan bagian brief *Benar / Perlu dibetulkan / Salah* (koreksi maks. 200 karakter), lalu tekan **Mulai desain** dan pilih **Claude Code** atau **Antigravity**. Aplikasi menulis `design-brief.md` dan mengaktifkan brief, lalu Execute membuka agent yang dipilih di terminal baru jika semua cek siap. Jika diarahkan ke **Siapkan**, selesaikan cek lalu tekan **Mulai desain sekarang**. Satu jendela = satu sesi agent.

Untuk Codex atau agent lain, buka **Pakai agent lain (Codex / Antigravity)**, salin kalimatnya, lalu gunakan di agent yang sudah tersambung ke Sibambo. Pilihan ini juga tersedia jika pembukaan terminal otomatis tidak didukung.

**Muat contoh** di beranda membuat brief baru dari salah satu dari enam persona (`demo-keluarga-muda`, `demo-multigenerasi`, `demo-pensiun`, `demo-usaha-rumah`, `demo-lewati-semua`, `demo-cibodas`). Cibodas memuat cerita asli owner, fakta lahan tanpa peta, dan dimensi ruang pasti. Jawaban yang diketahui sudah terisi, tetapi kamu tetap melewati setiap layar.

## 3. Di mana file disimpan

| Kondisi | Folder brief |
|---|---|
| Windows (default, aturan mesin owner) | `D:\projects\sibambo\outputs\silabs-briefs` |
| `SIBAMBO_ALLOW_ANY_DRIVE=1` | `<workspace>\outputs\silabs-briefs` |
| `SILABS_BRIEF_ROOT=<folder>` | folder itu (di mode ketat, folder di `C:` ditolak) |

Isi satu brief `b-YYYYMMDD-HHMMSS-xxxx\`: `brief.json`, `occupant-profile.json`, `site-context.json`, `site-snapshot.png`, `room-program.json`, `owner-story.json`, `brief-summary.json`, `design-brief.md`, dan `cache\` (respons sumber luar). **Mulai desain** menulis narasi sebelum `active.json` di folder induk menunjuk brief yang dibaca agent melalui `read_brief('narrative')`.

Dua tab pada brief yang sama: penulisan terakhir per bagian yang menang (tidak digabung).

## 4. Menghapus

Di beranda, **Hapus brief** → konfirmasi "Hapus semua jawaban brief ini dari komputer?". Folder brief dihapus; kalau brief itu aktif, `active.json` ikut dihapus. Brief lain tidak tersentuh.

## 5. Sumber luar dan aturan pemakaiannya

| Sumber | Dipakai untuk | Aturan |
|---|---|---|
| OpenStreetMap tile | peta | hanya tile standar, atribusi "© OpenStreetMap contributors", tanpa prefetch |
| Nominatim | cari tempat, nama kabupaten | dari server, maks. 1 request / 1,1 detik, User-Agent `silabs-generator/0.1 (local prototype)`, hanya saat Enter |
| Overpass | jalan, bangunan, fasilitas dalam 150 m | satu query per tapak, di-cache per brief |
| Open-Meteo | iklim 2025 dan ketinggian (kasar) | di-cache per brief |
| ThinkHazard | tingkat bahaya per kabupaten | aktif karena probe WP4 lulus |
| InaRISK | indeks bahaya per titik | **nonaktif**: probe WP4 gagal (timeout); tautan inarisk.bnpb.go.id tetap tampil |

Status sumber ada di `src/lib/server/sources.json`.

## 6. Tes otomatis

```powershell
bun test ./unit
node node_modules/@playwright/test/cli.js test
bun run check
```

Playwright menjalankan server dengan `SILABS_OFFLINE_FIXTURES=1` (semua sumber luar dari `fixtures/external/`) dan tile tiruan, jadi tidak ada request ke internet. Playwright memakai status tiruan dan merekam panggilan spawn tanpa membuka terminal atau Claude Code. Brief tes ditulis ke `.e2e-briefs/`.

## 7. User Test Card

**Yang berubah.** Aplikasi onboarding baru (tiga tahap + ringkasan) yang menulis brief ke `D:\projects\sibambo\outputs\silabs-briefs`, dan tool MCP `read_brief` di add-on Builder yang membacanya. Launcher Editor kini juga mendaftarkan Antigravity.

**Cara mulai.** Nyalakan aplikasi (§1) dan launcher Editor. Di playground, buka agent pilihanmu (Claude Code, Codex, atau Antigravity) yang tersambung ke server `sibambo`.

**Yang dilihat.**
- M1: jalur cepat dengan tempat yang kamu kenal; apakah setiap layar jelas, dan berapa lama (target ≤ 4 menit).
- M2: minta agent membaca brief dan mengusulkan denah; apakah ia memanggil `read_brief` dan menyebut asumsi serta label risiko.
- M3: tampilan semua tahap dan enam ilustrasi pasangan gambar di tahap 1.
- M4: peta dengan data langsung untuk dua lokasi; pencarian, gambar lahan, dan ringkasan jalan tanpa pesan pembatasan.

**Ide (tidak mengikat).** Coba persona `demo-lewati-semua` (semua dilewati), lahan hook dengan dua sisi jalan, atau KDB yang membuat program ruang kelebihan.

**Cara lapor.** Sebutkan **brief id** (`b-…`, tampil di panel akhir dan di beranda) dan **session id** dari `D:\projects\sibambo\outputs\mcp-sessions\` untuk sesi agent yang bersangkutan.
