import { expect, test } from 'bun:test';
import { compileDesignBrief, MAX_NARRATIVE, SECTION_TITLES } from '../src/lib/onboarding/designBrief';
import { personaDocuments, type Persona } from '../src/lib/onboarding/personas';
import { QUESTIONS } from '../src/lib/onboarding/questions';
import { COMPASS_DIRECTIONS, SITE_POSITIONS, SIDE_CONDITIONS, emptyStory } from '../src/lib/onboarding/story';
import fixture from '../fixtures/personas/demo-cibodas.json';

const briefId = 'b-20261209-100000-abcd', compiledAt = '2026-12-09T10:00:00+07:00';
const input = { briefId, compiledAt, ...personaDocuments(fixture as Persona, briefId, compiledAt) };

test('T5a nine exact headings in order', () => {
	const md = compileDesignBrief(input);
	expect(md.match(/^## .+$/gm)).toEqual(SECTION_TITLES.map((h, i) => `## ${i + 1}. ${h}`));
	for (const entry of input.story!.entries) expect(md).toContain('> ' + entry.text);
});
test('T5b Cibodas facts, exact room dimensions and owner intent retained', () => {
	const md = compileDesignBrief(input);
	for (const s of ['8 × 12', '96', 'hook', 'barat daya', '4 m', '1,5', 'sedang', 'barat laut', '33', '35', 'lempung', '1,8', 'balita', '4 × 4.5', '3.5 × 3.5', '3 × 3', 'adem', 'silau', 'carport']) expect(md).toContain(s);
	const siteAndProgram = md.split('## 4.')[1].split('## 6.')[0];
	expect(siteAndProgram).toContain('8 × 12 m (96 m²)');
	expect(siteAndProgram).toContain('| Ruang keluarga | 1 | 4 × 4.5 m (18 m²) |');
	expect(siteAndProgram).toContain('| Carport mobil | 1 |');
});
test('T5c no invalid tokens or untranslated option identifiers', () => {
	const md = compileDesignBrief(input);
	expect(md).not.toMatch(/undefined|null|NaN|\[object Object\]/);
	const outside = md.split('## 2.')[1];
	// Single-word option ids that are also Indonesian labels (e.g. sejuk, hook)
	// are valid prose. Hyphenated identifiers must never leak.
	const slugs = [...QUESTIONS.flatMap((q) => [...q.options, ...(q.pairs ?? []).flatMap((p) => [p.a, p.b])].map((o) => o.id)), ...COMPASS_DIRECTIONS, ...SITE_POSITIONS, ...SIDE_CONDITIONS];
	for (const slug of slugs.filter((s) => s.includes('-'))) expect(outside).not.toContain(slug);
});
test('T5d deterministic', () => {
	expect(compileDesignBrief(input)).toBe(compileDesignBrief(input));
});
test('T5e all null yields nine sections, explicit empty states', () => {
	const md = compileDesignBrief({ briefId: null, compiledAt: null, profile: null, site: null, program: null, story: null, summary: null });
	expect(md).toStartWith('# Brief desain — Rumah baru\n');
	expect(md.match(/^## .+$/gm)).toHaveLength(9);
	for (const line of ['_Pemilik tidak menulis cerita._', '_Lahan belum diketahui._', '_Tidak ada._', '_Tidak ada koreksi._']) expect(md).toContain(line);
	expect(md).not.toMatch(/undefined|null|NaN|\[object Object\]/);
});
test('T5f byte bound, Unicode-safe truncation, exactly one final newline', () => {
	const story = { ...emptyStory(briefId, compiledAt), entries: [{ stage: 'profil' as const, text: '🌳'.repeat(30_000) }] };
	const md = compileDesignBrief({ ...input, story });
	expect(Buffer.byteLength(md)).toBeLessThanOrEqual(MAX_NARRATIVE);
	expect(md).toEndWith('\n');
	expect(md).not.toEndWith('\n\n');
	expect(md).not.toContain('�');
	expect(md).toContain('…\n\n## 2.');
});
test('T5g owner-measured lot without a map: budget unchecked only for missing building rules', () => {
	const md = compileDesignBrief(input);
	expect(md).toContain('Anggaran luas belum dicek karena aturan bangunan belum diketahui; luas lahan menurut pemilik 96 m².');
	expect(md).toContain('- Anggaran luas belum dicek terhadap aturan bangunan.');
	expect(md).not.toContain('Anggaran luas belum diketahui.');
	expect(md.slice(md.indexOf('## 2.'))).not.toMatch(/lahan belum diketahui/i);
});
test('T5h without both owner dimensions the old budget sentences stay', () => {
	const { lotDepthM: _, ...widthOnly } = input.story!.siteFacts;
	for (const story of [{ ...input.story!, siteFacts: widthOnly }, null]) {
		const md = compileDesignBrief({ ...input, story });
		expect(md).toContain('Anggaran luas belum dicek karena lahan belum diketahui.');
		expect(md).toContain('- Anggaran luas belum diketahui.');
		expect(md).not.toContain('menurut pemilik');
	}
});
