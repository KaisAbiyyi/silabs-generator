import { expect, type Locator, type Page, type APIRequestContext } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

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
