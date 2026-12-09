import { expect, type Locator, type Page, type APIRequestContext } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

export const BRIEF_ROOT = path.join(process.cwd(), '.e2e-briefs');

/** Keyboard only: press Tab until the locator has focus. */
export async function tabTo(page: Page, target: Locator, max = 60) {
	for (let i = 0; i < max; i++) {
		if (await target.evaluate((el) => el === document.activeElement).catch(() => false)) return;
		await page.keyboard.press('Tab');
	}
	throw new Error(`could not reach ${target} by Tab`);
}

/** Keyboard only: Tab into the radio group, then arrow keys to the target (native radio behaviour). */
export async function selectRadio(page: Page, target: Locator) {
	const name = await target.getAttribute('name');
	const group = page.locator(`input[type="radio"][name="${name}"]`);
	const n = await group.count();
	for (let i = 0; i < 80; i++) {
		const inGroup = await page.evaluate((nm) => (document.activeElement as HTMLInputElement | null)?.name === nm, name);
		if (inGroup) break;
		await page.keyboard.press('Tab');
	}
	for (let i = 0; i <= n; i++) {
		if (await target.evaluate((el) => el === document.activeElement)) { await page.keyboard.press('Space'); return; }
		await page.keyboard.press('ArrowDown');
	}
	throw new Error(`could not reach radio ${target}`);
}

export async function pressOn(page: Page, target: Locator, key: 'Space' | 'Enter') {
	await tabTo(page, target);
	await page.keyboard.press(key);
}

export async function createBrief(request: APIRequestContext, persona?: string) {
	const r = await request.post('/api/brief', { data: persona ? { persona } : {} });
	expect(r.status()).toBe(201);
	return (await r.json()) as { brief: { briefId: string }; persona: any };
}

export function readJson(briefId: string, file: string) {
	return JSON.parse(fs.readFileSync(path.join(BRIEF_ROOT, briefId, file), 'utf8'));
}
export function exists(...parts: string[]) {
	return fs.existsSync(path.join(BRIEF_ROOT, ...parts));
}

/** A blank 256×256 RGBA PNG (light grey), built in memory for mocked OSM tiles. */
export function blankTilePng(): Buffer {
	const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
	const crc = (b: Buffer) => { let c = 0xffffffff; for (const x of b) c = crcTable[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
	const chunk = (type: string, data: Buffer) => {
		const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
		const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
		const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
		return Buffer.concat([len, td, c]);
	};
	const ihdr = Buffer.alloc(13);
	ihdr.writeUInt32BE(256, 0); ihdr.writeUInt32BE(256, 4); ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
	const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(256 * 4, 0xee)]);
	const raw = Buffer.concat(Array.from({ length: 256 }, () => row));
	return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

/** Navigate and wait until SvelteKit has hydrated (layout sets html[data-hydrated]). */
export async function gotoReady(page: import('@playwright/test').Page, url: string) {
	await page.goto(url);
	await page.locator('html[data-hydrated="1"]').waitFor({ state: 'attached', timeout: 60_000 });
}
