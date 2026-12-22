# IMPLEMENTATION REVIEW — SIB-EXP-ONBOARD-001 WP-01, WP-02, WP-06, WP-09, WP-10 dan kualifikasi ulang SE-05

| Field | Nilai |
|---|---|
| Review ID | SIB-EXP-ONBOARD-001-WP01-WP10 |
| Versi | 1.0 |
| Tanggal | 2026-12-21, Asia/Jakarta |
| Reviewer | Claude Opus 5.5 (`claude-opus-5-5`), disebut layak di `AGENTS.md`. Tanpa subagent, tanpa menjalankan LLM terhadap MCP. |
| Rencana | [SIB-EXP-ONBOARD-001 v1.1](../implementation-plan/MASTER_IMPLEMENTATION_PLAN_2026-12-09_SIB-EXP-ONBOARD-001_v1.1.md) |
| Menggantikan | Verdict BLOCKED pada [kualifikasi SE-05 15 November](IMPLEMENTATION_REVIEW_2026-11-15_SIB-SE05-INTEGRATION-QUALIFICATION-001_v1.0.md), khusus temuan F1. Bukti lamanya tetap historis. |
| Riwayat | v1.0: review pertama |

## Verdict

| Scope | PR | Verdict | Status |
|---|---|---|---|
| WP-06 cerita + ukuran pasti | [silabs 1](https://github.com/KaisAbiyyi/silabs-generator/pull/1) `f13c12c` | ACCEPT | merged `0e98bc5` |
| WP-09 izin MCP di launcher | [Editor 44](https://github.com/KaisAbiyyi/sibambo-editor/pull/44) `3e0d612` | ACCEPT | merged `75aabff` |
| WP-10 Siapkan + Execute | [silabs 2](https://github.com/KaisAbiyyi/silabs-generator/pull/2) `6fd0322` | Kode PASS | tahan sampai WP-07 merged |
| WP-01 pilih dinding luar (O-4) | [Editor 46](https://github.com/KaisAbiyyi/sibambo-editor/pull/46) `98c25d7` | CHANGES MADE | satu regresi diperbaiki reviewer; perlu review independen dan tes ulang owner |
| WP-02 reconnect | [Editor 41](https://github.com/KaisAbiyyi/sibambo-editor/pull/41) `8d1b29f` | Kode PASS | menunggu tes ulang owner |
| SE-05 ke `main` | [Builder 94](https://github.com/KaisAbiyyi/sibambo-bomc-builder/pull/94) `54f50da`, [Editor 24](https://github.com/KaisAbiyyi/sibambo-editor/pull/24) `75aabff` | Gate otomatis PASS, F1 CLOSED | belum disetujui untuk merge; keputusan owner |

## Temuan

1. **P1, diperbaiki — WP-01.** Box-select pada rumah managed memilih 1 instance + 125 face. Move dan Erase lalu gagal dengan "Selected face is outside the active edit context". `98c25d7` membuat box memilih container saja, dengan tes regresi window, crossing dan box kecil. Karena reviewer menulis perbaikan ini, reviewer lain yang harus menyetujui PR 46.
2. **P2, keputusan owner — WP-01.** Satu klik kini memilih face, bukan seluruh rumah. Move/Erase langsung setelah satu klik ditolak dengan pesan yang sama. Pilih lewat box-select atau outliner untuk memindah rumah.
3. **P2, terbuka — WP-06.** `tahap-2/+page.svelte::skipStage` tidak mengubah `siteFacts` menjadi `skipped`, sehingga fakta tapak lama bisa tercetak setelah WP-07. Diserahkan ke WP-07 (sekarang bagian Alvin).
4. **P2, diperbaiki — WP-10.** `start()` bisa mengaktifkan brief sebelum "Pesan untuk arsitek" tersimpan. Sekarang ditunggu dulu.
5. **P2, PR terbuka — SE-05.** CI lintas-repo masih menguji Builder `eb28489` (13 November), dan `agent-addon.spec.ts` masih mengharapkan 10 tool. Keduanya di [Editor 47](https://github.com/KaisAbiyyi/sibambo-editor/pull/47).

## F1 (15 November): CLOSED

Launcher asli dijalankan pada Editor `75aabff` + Builder `54f50da`. Klien MCP ber-skrip lalu tersambung memakai registrasi yang ditulis launcher, untuk Claude Code dan Codex: 11 tool, panduan terbaca, `EDITOR_OFFLINE` saat tab belum ada. File klien lama tidak lagi diiklankan, semua path yang diiklankan ada, token owner tidak ada di playground.

## Pemeriksaan yang dijalankan

| Pemeriksaan | Hasil |
|---|---|
| WP-06: check / unit / Playwright | 0 error / 102 pass / 10 dari 10 |
| WP-10 + main: check / unit / Playwright (agent palsu) | 0 error / 151 pass / 12 dari 12 |
| WP-09: launcher | 18 pass |
| WP-02 + SE-05: check / unit Editor | 0 error / 749 pass, 3 skip |
| WP-01 + SE-05: check / unit Editor | 0 error / 749 pass, 3 skip, 1 gagal karena Builder root menunjuk cabang WP-08 (13 topik); tes itu 23 pass dengan Builder SE-05 |
| Add-on browser `agent-addon.spec.ts` di SE-05, WP-01, WP-02 | 13 dari 13 di masing-masing, launcher berhenti bersih |
| Draft lintas-repo `run-se05.ts` pada pasangan terbaru | 8 dari 8 |
| P-C1 `claude auth status` | exit 0 saat login, 1 saat logout |
| CI hosted PR 94 / PR 24 pada HEAD yang sama | 17 / 20 sukses |

Bukti: `outputs/exp-onboard-v11/qualification-2026-12-21/`, `outputs/exp-onboard-v11-probes/2026-12-21/p-c1.txt`.

**Batas.** Percobaan awal gagal karena lingkungan penguji (versi Chromium salah; Ctrl+C tidak diteruskan dari Git Bash) dan diulang tanpa mengubah ambang. Tes authoring 21 kasus dari November tidak diulang. Tidak ada LLM yang dijalankan. Tidak ada klaim fidelity, sertifikasi atau remote.

## Gate manual

| Gate | Pemilik | Langkah | Harapan |
|---|---|---|---|
| O-4 | Kais | PR 46: klik dinding luar, minta agent menambah jendela di dinding terpilih; box-select rumah lalu Move | Hanya dinding itu yang terpilih; rumah pindah sebagai satu grup |
| Reconnect | Kais | PR 41: browser Offline 10 detik lalu Online | Agent tersambung lagi sendiri, tidak ada geometri ganda |
| M1, M2 | Kais | Pintu di 3D dan dokumen lama (SIB-EDITOR-DETAIL-001) | Pintu tertutup; dokumen lama berubah hanya setelah modul diedit |
| SE-05 | Kais | Proporsi visual, putus jaringan fisik, peringatan tutup tab | Frame terakhir tetap ada, tidak ada dinding ganda, Cancel mempertahankan dokumen |
| Merge `main` | Kais | Setujui merge PR 94 lalu PR 24 | Keputusan eksplisit per PR |

## Handoff

Urutan merge: Builder 104 → pin ulang Editor 45 → Editor 45; Editor 47; Editor 46 dan 41 setelah tes owner; silabs WP-07 → silabs 2. Pekerjaan berikutnya ada di tiga [handoff 21 Desember](../implementation-plan/README.md).
