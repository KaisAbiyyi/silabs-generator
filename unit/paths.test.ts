import { describe, expect, test } from 'bun:test';
import { C_DRIVE_MESSAGE, DEFAULT_BRIEF_ROOT_WIN, resolveBriefRoot } from '../src/lib/server/paths';

describe('U3 D10 defaults and C: refusal', () => {
	test('win32 strict default', () => {
		expect(resolveBriefRoot({ env: {}, platform: 'win32', repoRoot: 'D:\\projects\\sibambo\\silabs-generator' })).toBe(DEFAULT_BRIEF_ROOT_WIN);
	});
	test('win32 strict + C: root throws', () => {
		expect(() => resolveBriefRoot({ env: { SILABS_BRIEF_ROOT: 'C:\\x' }, platform: 'win32' })).toThrow(C_DRIVE_MESSAGE);
	});
	test('SIBAMBO_ALLOW_ANY_DRIVE=1: no throw, workspace default', () => {
		expect(resolveBriefRoot({ env: { SILABS_BRIEF_ROOT: 'C:\\x', SIBAMBO_ALLOW_ANY_DRIVE: '1' }, platform: 'win32' })).toBe('C:\\x');
		expect(resolveBriefRoot({ env: { SIBAMBO_ALLOW_ANY_DRIVE: '1' }, platform: 'win32', repoRoot: 'C:\\w\\silabs-generator' })).toBe('C:\\w\\outputs\\silabs-briefs');
	});
	test('non-Windows default under workspace', () => {
		expect(resolveBriefRoot({ env: {}, platform: 'linux', repoRoot: '/home/u/ws/silabs-generator' })).toBe('/home/u/ws/outputs/silabs-briefs');
	});
});
