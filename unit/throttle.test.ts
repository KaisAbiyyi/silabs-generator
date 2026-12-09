import { expect, test } from 'bun:test';
import { createThrottle, type Clock } from '../src/lib/server/throttle';

test('U17 three calls start at least 1100 ms apart (fake clock)', async () => {
	let t = 0;
	const clock: Clock = { now: () => t, sleep: async (ms) => { t += ms; } };
	const throttle = createThrottle(1100, clock);
	const starts: number[] = [];
	const task = async () => { starts.push(t); t += 5; return starts.length; };
	const results = await Promise.all([throttle(task), throttle(task), throttle(task)]);
	expect(results).toEqual([1, 2, 3]);
	expect(starts.length).toBe(3);
	expect(starts[1] - starts[0]).toBeGreaterThanOrEqual(1100);
	expect(starts[2] - starts[1]).toBeGreaterThanOrEqual(1100);
});

test('a failing task does not break the chain', async () => {
	let t = 0;
	const clock: Clock = { now: () => t, sleep: async (ms) => { t += ms; } };
	const throttle = createThrottle(1100, clock);
	await expect(throttle(async () => { throw new Error('x'); })).rejects.toThrow('x');
	expect(await throttle(async () => t)).toBeGreaterThanOrEqual(1100);
});
