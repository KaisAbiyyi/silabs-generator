import { describe, expect, test } from 'bun:test';
import { resolveBriefRoot } from '../src/lib/server/paths';

const win = { platform: 'win32' as const, repoRoot: 'C:\\work\\silabs-generator' };
const none = () => false;

describe('U3 D9 brief folder', () => {
	test('by default it is inside the repository, on any drive', () => {
		expect(resolveBriefRoot({ ...win, env: {}, exists: none })).toBe('C:\\work\\silabs-generator\\.silabs\\briefs');
		expect(resolveBriefRoot({ env: {}, platform: 'linux', repoRoot: '/home/u/silabs-generator', exists: none })).toBe('/home/u/silabs-generator/.silabs/briefs');
	});
	test('briefs that already exist beside the repository stay in use', () => {
		const asked: string[] = [];
		const found = (folder: string) => { asked.push(folder); return true; };
		expect(resolveBriefRoot({ ...win, env: {}, exists: found })).toBe('C:\\work\\outputs\\silabs-briefs');
		expect(asked).toEqual(['C:\\work\\outputs\\silabs-briefs']);
	});
	test('SILABS_BRIEF_ROOT wins and SILABS_DATA_ROOT moves the default', () => {
		expect(resolveBriefRoot({ ...win, env: { SILABS_BRIEF_ROOT: 'D:\\briefs' }, exists: () => true })).toBe('D:\\briefs');
		expect(resolveBriefRoot({ ...win, env: { SILABS_DATA_ROOT: 'D:\\data' }, exists: none })).toBe('D:\\data\\briefs');
	});
});
