# MASTER IMPLEMENTATION PLAN — SIB-BOMC-UP-AXIS-001 v1.0

**File buatan Editor berdiri tegak di Rooms, Benchmark, dan semua pembaca BOMC lain**

| Field | Nilai |
|---|---|
| Versi / tanggal | 1.0 / 2026-12-24, Asia/Jakarta |
| Penulis | Claude Opus 5.6 (`claude-opus-5-6`). Dasar kelayakan: memenuhi aturan kemampuan minimum di `AGENTS.md`, dan ditugaskan langsung oleh owner ("Tulis PLAN-nya", 2026-12-24) |
| Status | **PROPOSED — menunggu persetujuan Kais.** Desain: **FROZEN — SAFE FOR LOWER-CAPABILITY EXECUTION** |
| Lingkup | `sibambo-editor` (penulis dan pembaca BOMC), `sibambo-rooms`, `sibambo-benchmark` (pembaca) |
| Basis kode | Editor `work/se-05/full-sync-20261113` @ `e11383dbcfa83ad39dbc4f051105f02001e51793`; Rooms `main` @ `79b0103d2d40dc187d730cb33f33994f1089156e`; Benchmark `main` @ `aa34bad2581476ec8379cef882fb1c5e161c1013` |
| Supersedes | — |

Riwayat: v1.0 terbitan pertama. PLAN saja; belum ada kode produk yang diubah.

## Objective and User-Visible Definition of Done

1. Rumah yang disimpan dari Editor **versi baru** tampil tegak di Rooms, Benchmark, dan pembaca BOMC lain, termasuk versi pembaca yang sudah beredar.
2. File yang **sudah terlanjur disimpan** dengan Editor lama juga tampil tegak di Rooms dan Benchmark, tanpa harus dibuka dan disimpan ulang.
3. Di Editor sendiri tidak ada yang berubah: file lama dan baru terbuka sama, tegak, dan tetap bisa diedit.
4. File SketchUp dan file Builder tampil persis seperti sebelumnya.

## Current-State Findings

| # | Fakta | Bukti |
|---|---|---|
| F1 | Dokumen Editor di memori memakai **Y ke atas**. Matriks instance root wajib identitas (`ROOT_MATRIX`) | `packages/bomc-document/src/document.ts` `ROOT_MATRIX`, validasi `root instance matrix must be positive-zero identity` |
| F2 | `encodeModel` menulis byte koordinat `5` = tangan kanan, **Z ke atas**, tetapi posisi, normal, matriks, dan bounds ditulis mentah dalam Y ke atas | `packages/bomc-document/src/section-codec.ts` `encodeModel`, `encodeTransforms`, `encodeSection` |
| F3 | Pembaca impor hanya menerima byte koordinat tangan kanan + Z ke atas, lalu memutar semua data (x, y, z) → (x, z, −y) untuk layar | `packages/e4-import/src/bomc-loader.ts` di Editor, Rooms, dan Benchmark: `decodeModel`, `collectOccurrences` |
| F4 | Pembaca impor **menerapkan matriks root**: `collectOccurrences` mulai dari `model.rootNode` dengan induk identitas. `model.bounds` dari file tidak dipakai untuk menggambar | fungsi yang sama |
| F5 | Hanya Editor yang menulis section 241 berawalan `BWEB`. Builder dan plugin SketchUp tidak menulisnya, dan datanya benar-benar Z ke atas | `encodeAuthoring`; Builder `compatibility/bomc-1.2-matrix.json` |
| F6 | Penulis selalu menulis satu baris TRANSFORMS per instance, jadi baris root tidak pernah dipakai bersama | `encodeTransforms` |
| F7 | Cache `BomcWriter` hanya hidup di memori. Membuka file tidak mengisi cache, jadi menyimpan file lama selalu menulis ulang section 1 dan 13 | `packages/bomc-document/src/writer.ts` `sectionCache` |
| F8 | Tidak ada tes yang memeriksa arah model. `consumer-compatibility.test.ts` memuat ketiga pembaca tetapi hanya menghitung baris | file tersebut |

### Hasil prototipe (di worktree sementara, tidak di-commit)

| Uji | Hasil |
|---|---|
| 9 file Editor (8 nyata, 1 contoh) disimpan bentuk baru, dibuka di Editor/Rooms/Benchmark **tanpa mengubah pembaca** | tegak semua; bentuk lama rebah semua (satu file kosong, trivial) |
| 9 file bentuk lama dengan aturan pembaca baru | tegak semua, di ketiga pembaca |
| Decoder Ruby plugin pada file contoh | tinggi Z 5,55 m, sebelumnya 13,0 m (salah); header bounds cocok |
| Pembaca lama `model-eval`, kotak uji | tegak dengan file baru tanpa diubah |
| Buka → simpan → buka | graph identik; simpan kedua byte-identik; ukuran berubah 0 sampai 16 byte |
| Satu model SketchUp (M01) dengan dan tanpa aturan baru | bounds dan scene identik. Dua model lain (M02, M03) tidak bisa dibandingkan di Bun karena dekode gambar |
| Tes dengan kode persis di PLAN ini | Editor: 755 tes unit aplikasi dan tes arah lulus, `packages` tanpa kegagalan baru. Rooms: 160 + 469 lulus. Benchmark: 129 lulus. Pemeriksaan tipe 0 error di ketiganya |
| Editor `main` yang live membuka file baru | menolak dengan `INVALID_SOURCE`; tidak pernah tampil salah diam-diam |

## Root Cause / Gap

Penulis Editor **mendeklarasikan** Z ke atas tetapi **mengisi** data Y ke atas. Pembaca mempercayai deklarasi itu dan memutar model sekali terlalu banyak. Editor sendiri tidak terpengaruh karena jalur edit membaca graph langsung tanpa putaran.

## Locked Architecture Decisions

- **D1. Putaran disimpan di matriks instance root saat menulis.** Matriks root di file = `WIRE_ROOT`, column-major `[1,0,0,0, 0,0,1,0, 0,-1,0,0, 0,0,0,1]`, yaitu (x, y, z) → (x, −z, y). Posisi mesh, normal, dan matriks instance lain ditulis sama persis seperti sekarang.
- **D2. MODEL bounds di file ditulis dalam Z ke atas.** `min = [min.x, 0 − max.z, min.y]`, `max = [max.x, 0 − min.z, max.y]`. Tulis `0 - v`, **bukan** `-v`, supaya tidak muncul `-0`.
- **D3. Graph di memori tidak berubah.** Pembaca Editor mengembalikan root ke identitas. `ROOT_MATRIX`, worker, UI, dan MCP tidak disentuh.
- **D4. Penanda lama/baru adalah matriks root itu sendiri.** Tidak ada versi, section, flag, atau field baru. `WIRE_ROOT` = baru; identitas = lama; selain itu = `UNSUPPORTED_FEATURE`.
- **D5. Byte koordinat tetap `5`.** Sekarang isinya menjadi benar.
- **D6. File lama ditegakkan di pembaca impor** oleh satu fungsi, `uprightLegacyWebRoot`, dengan isi **byte-identik** di tiga repo. Syaratnya, semua harus terpenuhi: ada section 241, isinya berawalan `BWEB`, matriks root identitas, dan baris root tidak dipakai instance lain.
- **D7. Section 241 yang rusak tidak menggagalkan pembaca impor**, karena sebelumnya section itu memang diabaikan. Model dibuka tanpa aturan lama.
- **D8. Tidak ada migrasi massal.** File pengguna tidak ditulis ulang otomatis. Membuka dan menyimpan di Editor baru sudah memperbaikinya.

Ditolak: mendeklarasikan Y ke atas (semua pembaca menolaknya, F3); memutar semua posisi dan matriks (modul arsitektur memakai Z lokal, dan Editor lama akan membukanya rebah tanpa peringatan); hanya memperbaiki pembaca (file tetap salah untuk SketchUp dan alat lain).

## Data and Control Flow

**Sebelum:** graph Y-up → file mengaku Z-up, root identitas → pembaca memutar → **rebah**.

**Sesudah, file baru:** graph Y-up → file dengan root `WIRE_ROOT` (isi dunia benar-benar Z-up) → pembaca memutar → **tegak**. Editor: `WIRE_ROOT` dikenali → root identitas → graph sama.

**Sesudah, file lama:** root identitas + `BWEB` → pembaca impor mengganti baris root dengan `WIRE_ROOT` di memori → alur yang sama → **tegak**.

## Change Surface

**Harus berubah**

| Repo | File |
|---|---|
| Editor | `packages/bomc-document/src/section-codec.ts`; baru `packages/bomc-document/src/up-axis.test.ts`; `tooling/testing/authoring-interop.ts`; `tooling/performance/bomc-writer/interop.ts` |
| Editor, Rooms, Benchmark | `packages/e4-import/src/bomc-loader.ts` (2 baris); baru `packages/e4-import/src/legacy-web-root.ts` dan `legacy-web-root.test.ts` |

**Bersyarat:** tidak ada.

**Hanya dibaca:** `document.ts`, `writer.ts`, `reader.ts`, `container.ts`, `apps/editor/src/lib/arch/convention.ts`, `bom_engine_plugin/bom_engine/bomc_decoder.rb`, `model-eval`.

**Tidak boleh berubah:** aturan root identitas di memori; geometri dan modul arsitektur; deteksi ruang di Rooms; perhitungan dan data ukur Benchmark; `AXIS_TO_THREE` / `AXIS_FROM_THREE`; Builder; plugin SketchUp dan RBZ; pin commit di workflow.

## Implementation Contracts

### C1 — `sibambo-editor/packages/bomc-document/src/section-codec.ts`

1. Setelah `export type EncodedSection`, tambahkan:

```ts
const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] as const;
/** Column-major (x, y, z) -> (x, -z, y): the file is +Z up, the document is +Y up. Files saved before this hold IDENTITY. */
const WIRE_ROOT = [1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1] as const;

function sameMatrix(left: readonly number[], right: readonly number[]) {
	return left.every((value, index) => Object.is(value, right[index]));
}

function wireBounds({ min, max }: GraphBounds): GraphBounds {
	return { min: [min[0], 0 - max[2], min[1]], max: [max[0], 0 - min[2], max[1]] };
}
```

2. `encodeTransforms`: di dalam loop, nilai yang ditulis menjadi `(instance.kind === 'root' ? WIRE_ROOT : instance.matrix)[index]!`. Urutan indeks dan jumlah baris tetap.
3. `encodeSection`, cabang `type === 1`: `encodeModel(snapshot, layout, wireBounds(deriveGraphBounds(graph)), edgesByMesh)`.
4. `decodeWebGraph`: tepat setelah array `matrices` selesai dibuat dan **sebelum** `const instances: Instance[] = …`:

```ts
	const rootRow = instanceKinds.indexOf(1);
	const wireFrame = rootRow >= 0 && sameMatrix(matrices[rootRow]!, WIRE_ROOT);
	if (wireFrame) matrices[rootRow] = [...IDENTITY];
	else if (rootRow >= 0 && !sameMatrix(matrices[rootRow]!, IDENTITY)) throw new BomcDocumentError('UNSUPPORTED_FEATURE', 'Root transform is outside web-core-v1.');
```

5. `decodeWebGraph`, di akhir: `const derivedBounds = wireFrame ? wireBounds(deriveGraphBounds(graph)) : deriveGraphBounds(graph);`. Perbandingan `Object.is` sesudahnya tetap.

Jangan mengekspor simbol baru. Kalau `rootRow` tidak ada, biarkan pemeriksaan root yang sudah ada di bawahnya yang menolak file.

### C2 — `packages/e4-import/src/legacy-web-root.ts` (baru; isi identik di Editor, Rooms, Benchmark)

```ts
/** Editor authoring section. Only Editor-written files carry it, and its payload starts with "BWEB". */
const WEB_AUTHORING_SECTION = 241;
const WEB_AUTHORING_MAGIC = [0x42, 0x57, 0x45, 0x42] as const;
const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] as const;
/** Column-major (x, y, z) -> (x, -z, y): Editor +Y-up document to BOMC +Z-up file. */
const Y_UP_TO_Z_UP = [1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1] as const;

type SectionSource = {
	has(type: number): boolean;
	load(type: number, required?: boolean): Promise<Uint8Array | undefined>;
	release(type: number): void;
};

/**
 * Editor files saved before SIB-BOMC-UP-AXIS-001 declare +Z up but hold +Y-up data under an identity root.
 * Rotates that root row in place; every other file is left untouched. Returns whether it rotated.
 */
export async function uprightLegacyWebRoot(
	container: SectionSource, transforms: Float64Array, instances: ReadonlyArray<{ transform: number }>, rootNode: number
): Promise<boolean> {
	const root = instances[rootNode];
	if (!root || !container.has(WEB_AUTHORING_SECTION)) return false;
	const start = root.transform * 16;
	if (start + 16 > transforms.length || !IDENTITY.every((value, index) => transforms[start + index] === value)) return false;
	if (instances.some((row, index) => index !== rootNode && row.transform === root.transform)) return false;
	let isWebAuthoring = false;
	try {
		const section = await container.load(WEB_AUTHORING_SECTION, false);
		isWebAuthoring = section !== undefined && WEB_AUTHORING_MAGIC.every((value, index) => section[index] === value);
	} catch {
		// These readers never needed section 241: an unreadable one must not stop the file from opening.
	} finally {
		container.release(WEB_AUTHORING_SECTION);
	}
	if (isWebAuthoring) transforms.set(Y_UP_TO_Z_UP, start);
	return isWebAuthoring;
}
```

### C3 — `packages/e4-import/src/bomc-loader.ts` (Editor, Rooms, Benchmark)

- Tambahkan `import { uprightLegacyWebRoot } from './legacy-web-root';` sebagai impor pertama.
- Di `BomcLoader.load`, tepat setelah baris `const { transforms } = await decodeReleased(container, BOMC_SECTION.TRANSFORMS, …);` dan sebelum loop yang mengisi `definitions[owner].nodes`, tambahkan `await uprightLegacyWebRoot(container, transforms, instances, model.rootNode);`.
- Tidak ada perubahan lain. File ini di tiga repo **tidak sama**; jangan menyalinnya antar repo. Pertahankan akhir baris (CRLF/LF) yang sudah ada.

### C4 — alat pemeriksa di Editor (harapan saja)

Kedua alat memegang konstanta sendiri dan tidak mengimpornya dari codec, supaya tetap independen: `const FILE_ROOT_MATRIX = [1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1];`

`tooling/testing/authoring-interop.ts`:
- `compareReaderProjection` bagian `groups`: matriks yang diharapkan `FILE_ROOT_MATRIX`, bukan `THREE_IDENTITY`. Pemeriksaan `rootTransform.expected` pada graph tetap `THREE_IDENTITY`.
- `expectedReaderFaces`: titik dan lubang yang diharapkan adalah koordinat graph mentah `[x, y, z]` dengan `Math.fround`, dan normal `[n0, n1, n2]` dengan `Math.fround`. Tambahkan fungsi `documentPoint(positions, vertex)` untuk ini.
- `expectedReaderTriangles` **tetap** memakai `projectPoint`, karena alat itu membaca posisi lokal mesh sebelum matriks grup.
- `compareRubyGraph`: matriks instance dengan `kind === 'root'` memakai `FILE_ROOT_MATRIX`, baik di `matrix_f64le` maupun di hitungan `transforms`.

`tooling/performance/bomc-writer/interop.ts`, fungsi pembuat proyeksi: matriks instance root = `FILE_ROOT_MATRIX`; `bounds` = `min [min0, 0 - max2, min1]`, `max [max0, 0 - min2, max1]`.

C1, C2, C3, T1, dan T2 di PLAN ini sudah dijalankan persis seperti tertulis di worktree sementara. C4 **belum** dijalankan; nilainya diturunkan dari pembacaan kode dan dari hasil pembaca asli.

## Invariants

1. Graph hasil buka file baru `toStrictEqual` dengan graph sebelum disimpan, dan root-nya identitas.
2. File lama dan file baru dari graph yang sama menghasilkan graph yang sama.
3. Simpan → buka → simpan menghasilkan byte yang sama.
4. Bounds dari pembaca impor sama dengan `deriveGraphBounds` atas instance yang terlihat (toleransi 1e-5), untuk file lama dan baru.
5. File tanpa section 241 tidak pernah memuat atau memutar apa pun lewat aturan baru.
6. Byte pertama section MODEL tetap `[1, 1, lebar string, 5]`.
7. `legacy-web-root.ts` byte-identik di tiga repo setelah normalisasi akhir baris.

## Edge Cases and Failure Semantics

| Kasus | Perilaku |
|---|---|
| File kosong | Root baru tetap ditulis; bounds nol tanpa `-0` |
| Matriks root lain di file ber-`BWEB` | Editor: `UNSUPPORTED_FEATURE`, terbuka sebagai penampil saja. Pembaca impor: matriks dipakai apa adanya |
| Section 241 bukan `BWEB`, atau rusak | Tidak diputar, tidak gagal |
| File baru dibuka Editor versi lama, termasuk yang live di `main` sekarang | Ditolak dengan pesan kesalahan. Diterima sebagai batas; hilang setelah `main` diperbarui. File tidak rusak |
| File lama dibuka Rooms atau Benchmark versi lama | Tetap rebah sampai situsnya diperbarui |
| Hasil review ruang yang pernah disimpan di atas model rebah | Tidak dimigrasi. Kandidat ruang file Editor lama bisa berubah (satu file uji: 4 kandidat palsu menjadi 1) |
| Angka Benchmark yang sudah diukur | Tidak terpengaruh; korpusnya file SketchUp tanpa section 241 |

Di luar lingkup: ekspor BOMC ke SketchUp, mengedit BOMC buatan SketchUp, dan arah sumbu GLB atau format lain.

## Work Packages

Ketiganya bebas satu sama lain dan boleh paralel. Satu PR per repo.

### WP-A — Editor

- **Basis:** worktree baru dari `origin/work/se-05/full-sync-20261113`; branch `fix/bomc-up-axis`; PR ke branch SE-05, bukan `main`.
- **Risiko:** sedang (format file). **Pelaksana:** model apa pun yang mengikuti kontrak. **Review:** wajib sebelum merge.
- **Langkah:** (1) tambah `up-axis.test.ts` dan `legacy-web-root.test.ts` dari T1–T2; (2) jalankan: T1 harus gagal di 4 tes; (3) C1; (4) C2, C3; (5) C4; (6) jalankan pemeriksaan CP-A.
- **Bukti:** T1–T5.
- **Stop:** lihat Stop Conditions.

### WP-B — Rooms

- **Basis:** `origin/main`; branch `fix/bomc-legacy-up-axis`; PR ke `main`. **Risiko:** rendah.
- **Langkah:** tambah tes T2; C2; C3; jalankan `bun test ./packages`, `bun test apps/rooms/unit`, dan `bun run check`.
- **Merge memperbarui situs live**, jadi butuh persetujuan Kais untuk PR dan SHA itu.

### WP-C — Benchmark

- Sama dengan WP-B. Pemeriksaan: `bun test ./packages`, `bun run check`, dan tes `tooling/fidelity` setelah dependensinya dipasang seperti langkah di `.github/workflows/sib-r1-five-way.yml`. Fungsi `withoutImageDecoding` di `tooling/fidelity` harus tetap cocok tanpa diubah.

## Test and Verification Contract

**T1 — UNIT/INTEGRATION, Editor, `packages/bomc-document/src/up-axis.test.ts`.** Melindungi invarian 1–4. Tanpa C1, 4 dari 7 tes gagal.

```ts
import { describe, expect, test } from 'bun:test';
import { BomcLoader } from '../../e4-import/src/bomc-loader.js';
import { BomcDocument, deriveGraphBounds } from './document.js';
import { loadSection, parseDirectory } from './binary.js';
import { readWebBomc } from './reader.js';
import { BomcWriter } from './writer.js';
import type { BomcGraph } from './types.js';
import { createExtrusionPositiveGraph, createNestedGraph, createSharedGraph } from './test-fixtures/documents.js';

// Written by the Editor at 26d5f62, before the fix, from createExtrusionPositiveGraph().
const LEGACY_BOX = 'Qk9NQw0KGgoBAAIABAMCAREAAAAOAAAAIAAAAAAAAAABAAEAcAEAACYAAABeAAAAAQAAAAt2Eb4CAAEAmAEAAI0AAACvAQAACwAAAFpLIN0FAAAAKAIAADUAAAA1AAAAAQAAAJNGFYIGAAEAYAIAAB0AAABUAAAABgAAAJNF8DAHAAEAgAIAAC8AAAD8AAAAAQAAALoy94kIAAEAsAIAADcAAABQAAAAAQAAALig/QYJAAEA6AIAACIAAACcAAAABgAAAA/RvDkLAAAAEAMAAAsAAAALAAAAAQAAAJNBHuwMAAAAIAMAABYAAAAWAAAAAQAAANwMIZINAAEAOAMAABoAAABsAAAAAQAAAPpT8QEOAAAAWAMAADwAAAA8AAAADAAAAEiwZ/QRAAAAmAMAABgAAAAYAAAAAQAAAKUF35cUAAEAsAMAABIAAABMAAAAAQAAAA86xNLxAAAAyAMAADIAAAAyAAAAAQAAAJQw5rF4nGNkZGRlIAwcINQHewj9AEozMDACMRuUhmEQ4AHi/wwAeVwDrAAAeJyF0M0JAkEMhuH1KN4sQxDWv8tgFXYw7GYxh0lkJiPbgK3Yiq1Yht+ehUnghUCeU1Zd121QWRbMFl3RiF7ojT7oi9YwO3RDi6fZci2ssn9oYeMnTTxbzRT+L2HEUbCqhKxqLalDTSQWUmRpuCkOFHoPHDxw9MDJA2cPXBqApVgUIOcrico99D+zlpnGAAAAAQEAAAEAAAAACAAAAAAAAAAGAAAAAAAAAAwAAAAAAAAA/AAAAAAAAABQAAAAAAAAAAAAAAAAAAB4nGMEAjYGBgZ0jAn+4wAgE4BmgAELGAAA5VcYTQAAAHicY2RkYOBgYGA4AMRUBg74xT/YY5fGJQ4DD2DyaOaji8PMgYujmf/AHgAauAsDAHicY2RgYJAAYhUkmo2RkZGDiYmJl4mDkRWGWTnYgOIszCAZZhaQHCcXSAZBsnIwMrEBAEA5AZIAeJxjZGZgYGNgYJgAxNjBh/04xO3xq0OXJ1U/AwMAtxkJNQAAAAAAAAEBAQABAAAAAQEAAAAAAAABAQEBAQEAAAEAAAAJAf8AAP//AQD/AAB4nGNkZGAAIoYEIIaAD/ZwJlZAvjwA9GAD8QAAAAAAAAEBAAAMAAAAGAAAAP///////////////wAAAAAAAAAAAAAAAAABAAMABAECAQUCAwIGAwcEBQQHBQYGBwAAAAAGAAAABgAAAAAAAAAAAAAAAAAAAAAAAAB4nGNkYGSgFDCCAJAGAAEAAAgAAAAAAABCV0VCAQABAAEAAAAAAAAAAAAAAAIAAAAAAQAAAAEAAAAGAAAAAQAAAAEKAwQFBgcICQ==';
const fixtures: ReadonlyArray<[string, () => BomcGraph]> = [
	['box', createExtrusionPositiveGraph], ['nested', createNestedGraph], ['shared', createSharedGraph]
];

async function write(graph: BomcGraph) {
	const document = BomcDocument.fromGraph(graph);
	try { return (await new BomcWriter(document, { compressionMode: 'auto' }).write()).bytes; } finally { document.dispose(); }
}
async function read(bytes: Uint8Array) {
	const document = await readWebBomc(bytes.slice());
	try { return document.snapshot().graph; } finally { document.dispose(); }
}
async function section(bytes: Uint8Array, type: number) {
	const raw = await loadSection(bytes, parseDirectory(bytes, 'web-core').sections.find((entry) => entry.type === type)!);
	return new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
}

describe('BOMC up axis (SIB-BOMC-UP-AXIS-001)', () => {
	for (const [name, factory] of fixtures) {
		test(`${name}: the file is +Z up and every reader sees the Editor's own bounds`, async () => {
			const graph = factory();
			const bytes = await write(graph);
			const transforms = await section(bytes, 13);
			expect(Array.from({ length: 12 }, (_, index) => transforms.getFloat64(12 + index * 8, true))).toEqual([1, 0, 0, 0, 0, 1, 0, -1, 0, 0, 0, 0]);
			const loaded = await new BomcLoader().load(bytes.slice().buffer as ArrayBuffer, '', { prepareSolid: false });
			// Readers leave hidden instances out of their bounds.
			const bounds = deriveGraphBounds({ ...graph, instances: graph.instances.filter((row) => row.visible) });
			for (const [index, axis] of (['x', 'y', 'z'] as const).entries()) {
				expect(loaded.bounds.min[axis]).toBeCloseTo(bounds.min[index]!, 5);
				expect(loaded.bounds.max[axis]).toBeCloseTo(bounds.max[index]!, 5);
			}
		});

		test(`${name}: reopening returns the identical graph`, async () => {
			expect(await read(await write(factory()))).toStrictEqual(BomcDocument.fromGraph(factory()).snapshot().graph);
		});
	}

	test('a file saved before the fix still opens as the same graph, and saving it heals the file', async () => {
		const legacy = Uint8Array.from(Buffer.from(LEGACY_BOX, 'base64'));
		const graph = await read(legacy);
		expect(graph).toStrictEqual(BomcDocument.fromGraph(createExtrusionPositiveGraph()).snapshot().graph);
		const healed = await write(graph);
		expect((await section(healed, 13)).getFloat64(12 + 5 * 8, true)).toBe(1);
		expect(await write(await read(healed))).toEqual(healed);
	});
});
```

**T2 — UNIT, ketiga repo, `packages/e4-import/src/legacy-web-root.test.ts`.** Melindungi D6, D7, dan invarian 5. `LEGACY_BOX` adalah byte asli dari penulis lama (1.018 byte, SHA-256 `1b7ae1f3df3aee0a756863344227319a64d1313b3c31d31edef6530343fa477e`); jangan dibuat ulang dengan penulis baru.

```ts
import { describe, expect, test } from 'bun:test';
import { BomcLoader } from './bomc-loader';
import { uprightLegacyWebRoot } from './legacy-web-root';

// Written by the Editor at 26d5f62, before the fix: a box 2 m wide (X), 1 m tall (Y) and 0.5 m deep (Z).
const LEGACY_BOX = 'Qk9NQw0KGgoBAAIABAMCAREAAAAOAAAAIAAAAAAAAAABAAEAcAEAACYAAABeAAAAAQAAAAt2Eb4CAAEAmAEAAI0AAACvAQAACwAAAFpLIN0FAAAAKAIAADUAAAA1AAAAAQAAAJNGFYIGAAEAYAIAAB0AAABUAAAABgAAAJNF8DAHAAEAgAIAAC8AAAD8AAAAAQAAALoy94kIAAEAsAIAADcAAABQAAAAAQAAALig/QYJAAEA6AIAACIAAACcAAAABgAAAA/RvDkLAAAAEAMAAAsAAAALAAAAAQAAAJNBHuwMAAAAIAMAABYAAAAWAAAAAQAAANwMIZINAAEAOAMAABoAAABsAAAAAQAAAPpT8QEOAAAAWAMAADwAAAA8AAAADAAAAEiwZ/QRAAAAmAMAABgAAAAYAAAAAQAAAKUF35cUAAEAsAMAABIAAABMAAAAAQAAAA86xNLxAAAAyAMAADIAAAAyAAAAAQAAAJQw5rF4nGNkZGRlIAwcINQHewj9AEozMDACMRuUhmEQ4AHi/wwAeVwDrAAAeJyF0M0JAkEMhuH1KN4sQxDWv8tgFXYw7GYxh0lkJiPbgK3Yiq1Yht+ehUnghUCeU1Zd121QWRbMFl3RiF7ojT7oi9YwO3RDi6fZci2ssn9oYeMnTTxbzRT+L2HEUbCqhKxqLalDTSQWUmRpuCkOFHoPHDxw9MDJA2cPXBqApVgUIOcrico99D+zlpnGAAAAAQEAAAEAAAAACAAAAAAAAAAGAAAAAAAAAAwAAAAAAAAA/AAAAAAAAABQAAAAAAAAAAAAAAAAAAB4nGMEAjYGBgZ0jAn+4wAgE4BmgAELGAAA5VcYTQAAAHicY2RkYOBgYGA4AMRUBg74xT/YY5fGJQ4DD2DyaOaji8PMgYujmf/AHgAauAsDAHicY2RgYJAAYhUkmo2RkZGDiYmJl4mDkRWGWTnYgOIszCAZZhaQHCcXSAZBsnIwMrEBAEA5AZIAeJxjZGZgYGNgYJgAxNjBh/04xO3xq0OXJ1U/AwMAtxkJNQAAAAAAAAEBAQABAAAAAQEAAAAAAAABAQEBAQEAAAEAAAAJAf8AAP//AQD/AAB4nGNkZGAAIoYEIIaAD/ZwJlZAvjwA9GAD8QAAAAAAAAEBAAAMAAAAGAAAAP///////////////wAAAAAAAAAAAAAAAAABAAMABAECAQUCAwIGAwcEBQQHBQYGBwAAAAAGAAAABgAAAAAAAAAAAAAAAAAAAAAAAAB4nGNkYGSgFDCCAJAGAAEAAAgAAAAAAABCV0VCAQABAAEAAAAAAAAAAAAAAAIAAAAAAQAAAAEAAAAGAAAAAQAAAAEKAwQFBgcICQ==';
const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const UPRIGHT = [1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1];
const BWEB = new Uint8Array([0x42, 0x57, 0x45, 0x42, 1]);

function source(section: Uint8Array | Error | null) {
	const released: number[] = [];
	return {
		released,
		has: (type: number) => type === 241 && section !== null,
		load: async () => { if (section instanceof Error) throw section; return section ?? undefined; },
		release: (type: number) => { released.push(type); }
	};
}

describe('Editor files saved before the up-axis fix', () => {
	test('a legacy Editor file stands upright', async () => {
		const bytes = Uint8Array.from(Buffer.from(LEGACY_BOX, 'base64'));
		const loaded = await new BomcLoader().load(bytes.buffer as ArrayBuffer, '', { prepareSolid: false });
		expect(loaded.bounds.min).toMatchObject({ x: 0, y: 0, z: 0 });
		expect(loaded.bounds.max).toMatchObject({ x: 2, y: 1, z: 0.5 });
	});

	test('rotates only the root row of a legacy Editor file', async () => {
		const transforms = new Float64Array([...IDENTITY, ...IDENTITY]);
		const container = source(BWEB);
		expect(await uprightLegacyWebRoot(container, transforms, [{ transform: 0 }, { transform: 1 }], 0)).toBe(true);
		expect([...transforms]).toEqual([...UPRIGHT, ...IDENTITY]);
		expect(container.released).toEqual([241]);
	});

	test.each([
		['a SketchUp or Builder file without section 241', null, IDENTITY, [{ transform: 0 }]],
		['a section 241 that is not Editor authoring data', new Uint8Array([1, 2, 3, 4]), IDENTITY, [{ transform: 0 }]],
		['an unreadable section 241', new Error('checksum mismatch'), IDENTITY, [{ transform: 0 }]],
		['a new Editor file that is already upright', BWEB, UPRIGHT, [{ transform: 0 }]],
		['a root row shared with another instance', BWEB, IDENTITY, [{ transform: 0 }, { transform: 0 }]]
	] as Array<[string, Uint8Array | Error | null, number[], Array<{ transform: number }>]>)('leaves %s unchanged', async (_name, section, root, instances) => {
		const transforms = new Float64Array(root);
		expect(await uprightLegacyWebRoot(source(section), transforms, instances, 0)).toBe(false);
		expect([...transforms]).toEqual(root);
	});
});
```

**T3 — INTEGRATION, `packages/bomc-document/src/consumer-compatibility.test.ts`.** Tidak diubah. Butuh `sibambo-rooms` dan `sibambo-benchmark` sebagai folder tetangga; harus lulus 3 dari 3.

**T4 — UNIT, Editor.** `bun test ./apps/editor/unit` dan `bun test ./packages` tanpa kegagalan baru. Baseline `./packages` di mesin lokal punya 7 kegagalan karena variabel dan file uji tidak tersedia (`BMB021_BUILDER_DIR`, `BMB_FIXTURE_DIR`, S1/S2). `unit/guide` butuh `SIBAMBO_BUILDER_ROOT`. Catat daftar gagal sebelum dan sesudah; keduanya harus sama.

**T5 — BROWSER, Editor.** Simpan rumah contoh, buka lagi: `readiness` siap, model tegak pada tampilan pertama, 3 objek terpilih saat memilih semua. Lalu buka file yang sama di Rooms lokal: tinggi di sumbu Y sama dengan di Editor.

**T6 — STATIC.** `svelte-check` 0 error di ketiga aplikasi; `legacy-web-root.ts` sama di tiga repo.

Contoh kotak dan rumah buatan sendiri tidak cukup mewakili rumah buatan AI. Karena itu ada gerbang manual M1. `authoring-interop` memakai salinan pembaca Oktober di komputer owner; kalau tidak bisa dijalankan, catat `NOT_RUN`, jangan dianggap lulus.

## Expected Final Diff

- Editor: `section-codec.ts` sekitar +14/−3; loader +2; 3 file baru; dua alat pemeriksa di bawah 30 baris.
- Rooms dan Benchmark: loader +2; 2 file baru.
- Tanda melenceng: perubahan di `document.ts`, `apps/*/src`, `convention.ts`, `AXIS_*`, workflow, lockfile, atau tes lama yang harapannya dilonggarkan.

## Checkpoints

- **CP-A:** T1–T6 di Editor, CI hijau, diff sesuai bentuk di atas. Belum ada merge.
- **CP-B / CP-C:** T2, `./packages`, dan check hijau; CI hijau.
- **CP-D (gabungan):** ketiga branch berdampingan; 9 file uji owner atau setara, bentuk lama dan baru, tegak di ketiga pembaca. Gagal satu saja = jangan merge.
- **Urutan merge yang disarankan:** Rooms dan Benchmark dulu, lalu Editor. Urutan lain tetap aman.

## Stop Conditions

Berhenti dan laporkan bukti, jangan merancang ulang, kalau:
- ada penulis lain yang ternyata menulis `BWEB` dengan data Z ke atas;
- pembaca di basis terbaru tidak lagi menerapkan matriks root;
- T1 gagal pada graph identik atau byte identik;
- file tanpa section 241 berubah hasilnya;
- jangkar kode di C1–C4 tidak ditemukan.

## Manual Gates

| # | Siapa | Langkah | Hasil yang diharapkan |
|---|---|---|---|
| M1 | Kais | Buka satu rumah buatan AI yang **lama** di Rooms dan Benchmark versi baru | Langsung tegak |
| M2 | Kais | Buka rumah yang sama di Editor, simpan, lalu buka hasilnya di Rooms | Tegak, dan masih bisa diedit di Editor |
| M3 | Kais | Buka satu file dari SketchUp di Rooms | Sama seperti biasanya |

## Executor Completion Report Requirements

Laporkan: file yang berubah per repo; penyimpangan dari PLAN; perintah tes dan hasilnya, termasuk daftar gagal baseline; hal yang `NOT_RUN`; perbandingan diff dengan Expected Final Diff; SHA branch, PR, dan merge; langkah M1–M3 untuk Kais. Ringkasan ditulis di `docs/implementation-summary/`.

## Pemeriksaan akhir penulis

| Cara gagal yang mungkin | Penjaga |
|---|---|
| Model diputar dua kali | File baru tidak memenuhi syarat identitas (T2) |
| Arah putar terbalik, model tegak tapi terbalik | Kotak uji 2 × 1 × 0,5 memeriksa min dan max, bukan hanya ukuran (T1, T2) |
| Tes memakai file lama palsu dari penulis baru | Byte asli dikunci dengan SHA-256 |
| `-0` membuat file baru ditolak saat dibuka | `0 - v` dikunci di D2; pembacaan ulang diuji T1 |
| File SketchUp ikut berubah | Fungsi keluar lebih dulu saat section 241 tidak ada (T2, M3) |
| Harapan alat pemeriksa dilonggarkan supaya lulus | C4 mengunci nilai pastinya |

**FROZEN — SAFE FOR LOWER-CAPABILITY EXECUTION**
