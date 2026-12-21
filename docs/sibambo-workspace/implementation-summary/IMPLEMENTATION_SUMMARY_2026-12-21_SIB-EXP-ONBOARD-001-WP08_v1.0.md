# IMPLEMENTATION SUMMARY — SIB-EXP-ONBOARD-001 WP-08 v1.0

| Field | Nilai |
|---|---|
| Tanggal | 2026-12-21, Asia/Jakarta |
| Rencana | [v1.1](../implementation-plan/MASTER_IMPLEMENTATION_PLAN_2026-12-09_SIB-EXP-ONBOARD-001_v1.1.md) D4, D5, D12; C-B1, C-B2, C-B3 |
| Implementer | Claude Opus 5.5 (`claude-opus-5-5`), tanpa subagent |
| Status | **done** (gate otomatis); menunggu review independen dan merge |
| PR | [Builder 104](https://github.com/KaisAbiyyi/sibambo-bomc-builder/pull/104) `f96ef48a117192e84df8191358b6d493c42f2fe1`, [Editor 45](https://github.com/KaisAbiyyi/sibambo-editor/pull/45) `73ad2bf` |

## Yang berubah

- `read_brief` punya bagian `narrative` (teks, maks. 64 KiB, UTF-8) dan `story`; `program` menerima v1 dan v2.
- Topik panduan `design-process`: enam langkah dari memahami cerita sampai laporan "tujuan → langkah desain → di mana di model".
- `service/local_calls.py`: satu baris per panggilan `read_guide`/`read_brief` di `<run root>/local-calls/<tanggal>.jsonl`, tanpa isi.
- Editor: tes panduan mengenal topik ke-13; pin cp10 menunjuk head PR Builder.

## Pemeriksaan

- Builder penuh: 847 tes, 6 skip, 0 gagal (dasar 840 / 6). CI PR 104: 10 sukses.
- CP2: klien MCP stdio resmi tanpa LLM membaca `narrative` dan `design-process`; dua baris log muncul tanpa isi brief.
- Editor guide test terhadap cabang ini: 23 pass. CI PR 45: 12 sukses.

## Penyimpangan kecil

- `brief.md` juga menyebut bagian `story` dan tetap menjelaskan indeks.
- `log_local_call` juga menelan `ValueError`.

## Belum terbukti

Cara agent nyata memakai panduan ini (tes owner). `narrative` menjawab NOT_FOUND sampai WP-07 menulis `design-brief.md`.

## Posisi proyek

Tujuan induk: owner bercerita di web, lalu Claude Code mendesain rumah di Editor. Selesai: WP-05, WP-06, WP-09. Menunggu merge: WP-01, WP-02, WP-08, WP-10. Belum mulai: WP-07, WP-11, WP-12. Hasil berikutnya yang terlihat: WP-07, tombol Mulai desain menghasilkan `design-brief.md` yang bisa dibaca agent.

## User Test Card

Setelah WP-07 dan WP-10 merged: selesaikan satu brief, tekan **Mulai desain**, biarkan agent bekerja. Buka `<run root>\local-calls\<tanggal>.jsonl`; baris pertama harus `read_brief` narrative, lalu `read_guide` design-process. Laporkan brief id, session id, dan file itu.
