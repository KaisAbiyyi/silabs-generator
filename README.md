# SILABS: dari cerita rumah ke model 3D

Aplikasi web lokal. Kamu menjawab tiga tahap pertanyaan tentang rumah impianmu, menekan **Mulai desain**, memilih **Claude Code** atau **Antigravity**, lalu melihat rumahnya dibangun dalam 3D di tab SILABS yang sama. Semua yang dibutuhkan ada di repo ini.

> **Batas yang jujur.** Ini prototype dengan **data contoh** (`dataClass: "dummy"`). Agent desain berjalan di jendela terminalnya sendiri dan memakai akunmu di layanan itu. Peta memakai tile OpenStreetMap; pencarian lokasi, data sekitar, iklim, ketinggian, dan risiko diambil oleh server lokal (bukan browser). Batas lahan yang digambar **bukan batas kavling resmi**, dan angka risiko bersifat **indikatif, bukan kajian risiko resmi**.

## 1. Menyalakan

Yang perlu dipasang:

- [Bun](https://bun.sh) 1.4 atau lebih baru.
- [Claude Code](https://claude.com/claude-code) (perintah `claude`) atau [Antigravity](https://antigravity.google) (perintah `agy`), sudah login.
- Internet, untuk tile peta dan data lokasi.

```sh
git clone https://github.com/KaisAbiyyi/silabs-generator.git
cd silabs-generator
bun install
bun run dev
```

Buka `http://127.0.0.1:5176`. Server hanya mendengarkan di komputer ini.

Jika port 5176 terpakai, pilih port lain dengan `SILABS_PORT` (PowerShell: `$env:SILABS_PORT=5190; bun run dev`).

Untuk menjalankan versi build: `bun run build`, lalu `bun run start`.

Membuka terminal agent secara otomatis baru didukung di **Windows**. Di sistem lain, jalankan agent sendiri (lihat §5).

## 2. Dari cerita sampai model

1. **Cerita Rumahmu**: siapa yang tinggal, kebiasaan, suasana, prioritas. Jalur cepat ±12 layar; "Ceritakan lebih banyak" membuka sisa pertanyaan. Semua pertanyaan boleh dilewati; jawaban yang dilewati disimpan sebagai `skipped`, tidak diisi tebakan.
2. **Di Mana Rumahmu?**: cari tempat (tekan **Enter**; tidak ada pencarian saat mengetik), taruh pin, gambar lahan atau isi ukuran, tandai sisi jalan, isi KDB/GSB (atau **Tidak tahu**, maka dipakai asumsi KDB 60 % dan GSB depan 3 m). Tidak ada tombol GPS dan tidak ada citra satelit. Tahap ini bisa dilewati.
3. **Ruang Apa Saja?**: daftar ruang usulan dengan ukuran S/M/L (boleh diubah), anggaran luas terhadap lahan, peringatan, dan hubungan antar-ruang.
4. **Ringkasan**: tandai bagian brief *Benar / Perlu dibetulkan / Salah*, lalu **Mulai desain** dan pilih agent.
5. **Studio** terbuka, lalu membuka agent di terminal baru. Saat pertama kali, agent bisa bertanya apakah folder itu dipercaya: jawab ya, dan izinkan server MCP `silabs`.

**Muat contoh** di beranda membuat brief baru dari salah satu persona (`demo-keluarga-muda`, `demo-multigenerasi`, `demo-pensiun`, `demo-usaha-rumah`, `demo-lewati-semua`, `demo-cibodas`). Kamu tetap melewati setiap layar.

Di beranda, **0 · Siapkan agent desain** memeriksa apakah agent terpasang, sudah login, dan sambungannya siap. Sambungan ke Studio ditulis otomatis; tidak ada yang perlu disetel.

## 3. Studio

| Tombol | Fungsi |
|---|---|
| **Simpan** | menulis `model.bomc` ke folder brief. Tidak ada simpan otomatis; browser memperingatkan jika kamu keluar sebelum menyimpan. |
| **Unduh .bomc** / **Buka .bomc** | salinan model ke komputer, atau membuka file lain. File yang tidak bisa diubah ditampilkan untuk dilihat saja. |
| **Denah** | denah 2D per lantai dari model yang sama, bisa diunduh sebagai SVG. |
| **Pas layar** | mengembalikan kamera ke seluruh model. Putar, geser, dan zoom dengan mouse atau sentuhan. |
| **Jeda agent** | menolak perubahan dari agent sampai dilanjutkan. Membaca tetap boleh. |

Panel kanan menampilkan sambungan dan aktivitas agent. Obrolan dengan agent tetap ada di terminalnya. Hanya satu tab yang melayani agent: tab terbaru mengambil alih, dan tab lama bisa mengambilnya kembali dengan **Pakai tab ini**. Studio harus tetap terbuka selama agent bekerja.

## 4. Di mana file disimpan

Semua di dalam `.silabs/` pada folder repo (tidak ikut git):

| Folder | Isi |
|---|---|
| `.silabs/briefs/` | satu folder per brief `b-YYYYMMDD-HHMMSS-xxxx`: jawaban, `design-brief.md`, `model.bomc`, cache sumber luar; `active.json` menunjuk brief yang dibaca agent |
| `.silabs/playground/` | folder kerja agent, berisi pengaturan MCP yang ditulis SILABS |
| `.silabs/sessions/` | rekaman panggilan tool agent (tanpa rahasia; gambar hanya disimpan sidik jarinya) |
| `.silabs/run/` | alamat server dan kunci sementara untuk proses MCP; jangan dibagikan |

Jika sudah ada folder `outputs/silabs-briefs` di samping repo (instalasi lama), brief tetap disimpan di sana. `SILABS_BRIEF_ROOT`, `SILABS_PLAYGROUND`, dan `SILABS_DATA_ROOT` memindahkan folder-folder ini.

Di beranda, **Hapus brief** menghapus folder brief beserta modelnya. Brief lain tidak tersentuh.

## 5. Menjalankan agent sendiri

Buka Studio, lalu buka terminal di `.silabs/playground`, jalankan `claude` atau `agy`, dan ketik:

> Pakai MCP server silabs. Panggil read_brief('narrative') lalu desain rumah sesuai brief.

Pengaturan untuk dua agent itu ditulis saat kamu membuka **Siapkan** atau menekan **Mulai desain**. Agent lain yang mendukung MCP (stdio) bisa disambungkan sendiri:

```json
{
  "mcpServers": {
    "silabs": {
      "command": "node",
      "args": ["<folder SILABS>/scripts/silabs-mcp.mjs"],
      "env": { "SILABS_RUN_FILE": "<folder SILABS>/.silabs/run/server.json" }
    }
  }
}
```

## 6. Kalau ada masalah

| Gejala | Yang dilakukan |
|---|---|
| Agent bilang `EDITOR_OFFLINE` | buka Studio untuk brief itu dan biarkan tabnya terbuka |
| Agent bilang `SERVICE_OFFLINE` | nyalakan SILABS (`bun run dev`) dan buka halamannya sekali |
| Agent tidak melihat server `silabs` | tekan **Periksa lagi** di **Siapkan**, lalu mulai ulang agent dari folder playground |
| Antigravity tetap tidak melihat server `silabs` | **Siapkan → Antigravity → Pasang sambungan cadangan**, tutup terminalnya, lalu mulai lagi. Ini menambah `silabs` ke pengaturan Antigravity seluruh komputer; hapus dengan `agy mcp remove silabs` |
| "Path folder mengandung karakter yang tidak didukung" | pindahkan repo ke folder dengan nama ASCII tanpa `& % ^ ! " < > |` |
| Port 5176 terpakai | set `SILABS_PORT` |

## 7. Sumber luar dan aturan pemakaiannya

| Sumber | Dipakai untuk | Aturan |
|---|---|---|
| OpenStreetMap tile | peta | hanya tile standar, atribusi "© OpenStreetMap contributors", tanpa prefetch |
| Nominatim | cari tempat, nama kabupaten | dari server, maks. 1 request / 1,1 detik, User-Agent `silabs-generator/0.1 (local prototype)`, hanya saat Enter |
| Overpass | jalan, bangunan, fasilitas dalam 150 m | satu query per tapak, di-cache per brief |
| Open-Meteo | iklim 2025 dan ketinggian (kasar) | di-cache per brief |
| ThinkHazard | tingkat bahaya per kabupaten | aktif karena probe WP4 lulus |
| InaRISK | indeks bahaya per titik | **nonaktif**: probe WP4 gagal (timeout); tautan inarisk.bnpb.go.id tetap tampil |

Status sumber ada di `src/lib/server/sources.json`.

## 8. Tes otomatis

```sh
bun test ./unit
bun run check
bunx playwright install chromium   # sekali saja
bun run e2e
```

Playwright menjalankan server sendiri di port 5176 (atau `SILABS_PORT`) dengan sumber luar dari `fixtures/external/`, agent tiruan, dan data tes di `.e2e-briefs/` serta `.e2e-data/`. `SILABS_E2E_BUILD=1` menjalankan tes yang sama pada versi build. Tidak ada tes yang memanggil Claude Code, Antigravity, atau LLM mana pun: rantai agent diuji dengan klien MCP berskrip (`tests/agent.spec.ts`).

## 9. User Test Card

**Yang berubah.** SILABS berjalan sendiri: viewer 3D, simpan/buka model, server MCP `silabs`, dan peluncuran agent ada di repo ini.

**Cara mulai.** `bun install`, `bun run dev`, isi brief (atau **Muat contoh**), lalu **Mulai desain** dan pilih agent.

**Yang dilihat.**
- Apakah agent terbuka sekali saja, membaca brief, dan memakai server `silabs`.
- Apakah rumah muncul dan berubah di Studio saat agent bekerja; apakah nama aktivitasnya bisa dimengerti.
- **Simpan**, tutup tab, buka lagi: apakah model yang sama muncul.
- **Denah**, **Jeda agent**, dan tampilan di layar sempit.

**Cara lapor.** Sebutkan **brief id** (`b-…`) dan kirim rekaman sesi dari `.silabs/sessions/` yang bersangkutan.

## Lisensi

GPL-3.0-only (lihat `LICENSE`). Asal engine 3D: [`docs/ENGINE_ORIGIN.md`](docs/ENGINE_ORIGIN.md).
