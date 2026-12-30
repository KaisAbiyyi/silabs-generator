// The whole chain without an LLM: the official MCP client starts the real stdio server from the
// registration the running server writes at launch, which talks to that server, which talks to the
// Studio tab. Only the agent CLI itself is faked.
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { getDefaultEnvironment, StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

import { BRIEF_ROOT, gotoReady } from './helpers';

const DATA_ROOT = path.join(process.cwd(), '.e2e-data');
const PLAYGROUND = path.join(DATA_ROOT, 'playground');
const BRIEF_ID = 'b-20261230-130000-b001';
const NARRATIVE = '# Brief desain\n\nRumah kecil dua kamar.\n';
const TOOLS = ['check_model', 'describe_element', 'describe_scene', 'edit_model', 'get_floor_plan', 'measure', 'model_ops', 'query_region', 'read_brief', 'read_guide', 'render_view', 'undo'];
const MODULE = 'lhouse/ground';

/** The small house of the bundled recipes guide. */
function houseChanges(): unknown[] {
	const recipes = fs.readFileSync(path.join(process.cwd(), 'src', 'lib', 'server', 'studio', 'guide', 'recipes.md'), 'utf8').replace(/\r\n/g, '\n');
	const block = /```json example:recipe-l-house\.build\n([\s\S]*?)\n```/.exec(recipes);
	return JSON.parse(block![1]).args.changes;
}

function makeBrief() {
	const dir = path.join(BRIEF_ROOT, BRIEF_ID);
	fs.rmSync(dir, { recursive: true, force: true });
	fs.mkdirSync(dir, { recursive: true });
	fs.writeFileSync(path.join(dir, 'design-brief.md'), NARRATIVE);
	fs.writeFileSync(path.join(BRIEF_ROOT, 'active.json'), JSON.stringify({ schemaVersion: 'brief-active-v1', briefId: BRIEF_ID, activatedAt: '2026-12-30T13:00:00+07:00' }));
	return { model: path.join(dir, 'model.bomc') };
}

/** What "Mulai desain" asks of the server: it registers the MCP server and opens a (faked) terminal. */
async function launch(request: APIRequestContext, baseURL: string) {
	const token = /agentToken:"([0-9a-f]{32})"/.exec(await (await request.get('/')).text())![1];
	const response = await request.post('/api/agent/launch', {
		data: { agent: 'claude-code', briefId: BRIEF_ID }, headers: { 'x-silabs-token': token, origin: baseURL }
	});
	expect(response.status()).toBe(202);
}

/** An MCP client set up from the registration, as Claude Code would be. */
async function startAgent(env: Record<string, string> = {}) {
	const config = JSON.parse(fs.readFileSync(path.join(PLAYGROUND, '.mcp.json'), 'utf8')).mcpServers.silabs;
	const client = new Client({ name: 'silabs-e2e', version: '1.0.0' });
	await client.connect(new StdioClientTransport({ command: config.command, args: config.args, cwd: PLAYGROUND, env: { ...getDefaultEnvironment(), ...config.env, ...env } }));
	const call = async (name: string, args: Record<string, unknown> = {}) => {
		const result = await client.callTool({ name, arguments: args });
		return {
			isError: result.isError === true,
			content: result.content as { type: string; text?: string; data?: string; mimeType?: string }[],
			data: result.structuredContent as any
		};
	};
	return { client, call };
}

async function openStudio(page: Page) {
	await gotoReady(page, `/studio?brief=${BRIEF_ID}`);
	await expect(page.getByTestId('viewport')).toHaveAttribute('data-phase', 'ready');
	await expect(page.getByTestId('connection')).toHaveAttribute('data-state', 'connected');
}

/** How many clearly different colours a picture holds; a blank one holds one or two. */
function colours(page: Page, base64: string) {
	return page.evaluate(async (data) => {
		const image = new Image();
		image.src = `data:image/jpeg;base64,${data}`;
		await image.decode();
		const canvas = document.createElement('canvas');
		canvas.width = image.width;
		canvas.height = image.height;
		const context = canvas.getContext('2d')!;
		context.drawImage(image, 0, 0);
		const pixels = context.getImageData(0, 0, image.width, image.height).data;
		const seen = new Set<number>();
		for (let i = 0; i < pixels.length; i += 4) seen.add(((pixels[i] >> 4) << 8) | ((pixels[i + 1] >> 4) << 4) | (pixels[i + 2] >> 4));
		return { count: seen.size, width: image.width, height: image.height };
	}, base64);
}

test('an agent builds a house through MCP, and it is saved and reloaded in Studio', async ({ page, request, baseURL }) => {
	const errors: string[] = [];
	page.on('pageerror', (error) => errors.push(error.message));
	const brief = makeBrief();
	await gotoReady(page, '/');
	await launch(request, baseURL!);
	const { client, call } = await startAgent();
	try {
		expect((await client.listTools()).tools.map((tool) => tool.name).sort()).toEqual(TOOLS);
		expect(client.getInstructions()).toContain("read_brief('narrative')");
		// Without a Studio tab.
		expect((await call('describe_scene')).data.error.code).toBe('EDITOR_OFFLINE');
		expect((await call('read_guide', { topic: 'recipes' })).isError).toBe(false);
		expect((await call('read_brief', { part: 'narrative' })).content[0].text).toBe(NARRATIVE);

		await openStudio(page);
		expect((await call('read_brief')).isError).toBe(false);
		expect((await call('read_brief', { part: 'narrative' })).isError).toBe(false);
		expect((await call('describe_scene')).isError).toBe(false);
		const built = await call('edit_model', { changes: houseChanges() });
		expect(built.isError, JSON.stringify(built.data)).toBe(false);
		const checked = await call('check_model', { moduleId: MODULE, minSeverity: 'ERROR' });
		expect(checked.isError).toBe(false);
		const plan = await call('get_floor_plan', { moduleId: MODULE, format: 'json' });
		expect(plan.isError).toBe(false);

		const picture = await call('render_view', { view: 'iso', width: 640, height: 480 });
		expect(picture.isError, JSON.stringify(picture.data)).toBe(false);
		expect(picture.content[0]).toMatchObject({ type: 'image', mimeType: 'image/jpeg' });
		const seen = await colours(page, picture.content[0].data!);
		expect([seen.width, seen.height]).toEqual([640, 480]);
		expect(seen.count).toBeGreaterThan(8);
		fs.mkdirSync('test-results', { recursive: true });
		fs.writeFileSync('test-results/render-view.jpg', Buffer.from(picture.content[0].data!, 'base64'));

		// One more change, then take it back.
		const added = await call('edit_model', { changes: [{ op: 'add', moduleId: MODULE, element: { elementId: 'win-extra', kind: 'opening', hostElementId: 'shell', along: 9, width: 1, height: 1, sillHeight: 1, openingType: 'window' } }] });
		expect(added.isError, JSON.stringify(added.data)).toBe(false);
		const element = await call('describe_element', { ids: [`${MODULE}:win-extra`] });
		expect(element.isError, JSON.stringify(element.data)).toBe(false);
		expect((await call('undo')).isError).toBe(false);
		expect((await call('get_floor_plan', { moduleId: MODULE, format: 'json' })).data.poche).toEqual(plan.data.poche);
		expect(plan.data.poche.length).toBeGreaterThan(0);

		await expect(page.getByTestId('activity')).toContainText('Rancangan diubah');
		await expect(page.getByTestId('activity')).toContainText('Brief dibaca');
		await expect(page.getByTestId('progress')).toContainText('Menyusun denah, sudah dikerjakan');
		await expect(page.getByTestId('progress').locator('[aria-current=step]')).toContainText('Memeriksa hasil');

		// Pause stops writes but not reads.
		await page.getByRole('button', { name: 'Jeda agent' }).click();
		expect((await call('edit_model', { changes: [] })).data.error.code).toBe('PAUSED_BY_OWNER');
		expect((await call('describe_scene')).isError).toBe(false);
		await page.getByRole('button', { name: 'Lanjutkan agent' }).click();

		await page.screenshot({ path: 'test-results/studio-house-desktop.png' });
		await page.getByRole('button', { name: 'Denah', exact: true }).click();
		await expect(page.getByRole('dialog', { name: 'Denah 2D' }).locator('.poche').first()).toBeAttached();
		await page.screenshot({ path: 'test-results/studio-plan-desktop.png' });

		// Save, reload and compare what the agent reads.
		const before = await call('get_floor_plan', { moduleId: MODULE, format: 'json' });
		const scene = await call('describe_scene', { format: 'json' });
		await expect(page.getByTestId('save-state')).toHaveText('Belum disimpan');
		await page.getByRole('button', { name: 'Simpan' }).click();
		await expect(page.getByTestId('save-state')).toHaveText('Tersimpan');
		expect(fs.readFileSync(brief.model).subarray(0, 4).toString('latin1')).toBe('BOMC');
		await openStudio(page);
		await expect(page.getByTestId('save-state')).toHaveText('Tersimpan');
		const after = await call('get_floor_plan', { moduleId: MODULE, format: 'json' });
		expect({ ...after.data, revision: 0 }).toEqual({ ...before.data, revision: 0 });
		const reread = await call('describe_scene', { format: 'json' });
		// The writer lease belongs to the tab, not the model.
		expect({ ...reread.data, revision: 0, agents: null }).toEqual({ ...scene.data, revision: 0, agents: null });

		await page.setViewportSize({ width: 375, height: 740 });
		await page.screenshot({ path: 'test-results/studio-house-375.png' });
		await page.getByRole('button', { name: 'Agent', exact: true }).click();
		await page.screenshot({ path: 'test-results/studio-panel-375.png' });
		expect(errors).toEqual([]);
	} finally {
		await client.close();
	}
});

test('the newest tab takes the agent over, the first can take it back, and strangers are refused', async ({ page, context, request, baseURL }) => {
	makeBrief();
	fs.rmSync(path.join(BRIEF_ROOT, BRIEF_ID, 'model.bomc'), { force: true });
	await launch(request, baseURL!);
	const { client, call } = await startAgent();
	try {
		await openStudio(page);
		const second = await context.newPage();
		await openStudio(second);
		await expect(page.getByTestId('connection')).toHaveAttribute('data-state', 'superseded');
		expect((await call('describe_scene')).isError).toBe(false);
		await expect(second.getByTestId('activity')).toContainText('Model dibaca');
		await page.getByRole('button', { name: 'Pakai tab ini' }).click();
		await expect(page.getByTestId('connection')).toHaveAttribute('data-state', 'connected');
		await expect(second.getByTestId('connection')).toHaveAttribute('data-state', 'superseded');
		expect((await call('describe_scene')).isError).toBe(false);
		await expect(page.getByTestId('activity')).toContainText('Model dibaca');

		await second.close();
		await page.close();
		await expect.poll(async () => (await call('describe_scene')).data.error?.code).toBe('EDITOR_OFFLINE');

		expect((await request.post('/api/studio/mcp', { headers: { 'x-silabs-secret': 'f'.repeat(64) }, data: { tool: 'read_guide' } })).status()).toBe(403);
		expect((await request.post('/api/studio/mcp', { data: { tool: 'read_guide' } })).status()).toBe(403);
		expect((await request.post('/api/studio/stream', { headers: { 'x-silabs-token': 'wrong' } })).status()).toBe(403);
		expect((await request.post('/api/studio/result', { headers: { 'x-silabs-token': 'wrong' }, data: {} })).status()).toBe(403);
	} finally {
		await client.close();
	}
	// A registration that points nowhere: the service is reported as off, without hanging.
	const stale = await startAgent({ SILABS_RUN_FILE: path.join(DATA_ROOT, 'run', 'missing.json') });
	try {
		expect((await stale.call('read_guide')).data.error.code).toBe('SERVICE_OFFLINE');
	} finally {
		await stale.client.close();
	}
});
