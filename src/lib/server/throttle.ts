// Global request spacing (plan C-SITE 2): one promise chain, module-level.
export interface Clock { now(): number; sleep(ms: number): Promise<void> }
export const realClock: Clock = { now: () => Date.now(), sleep: (ms) => new Promise((r) => setTimeout(r, ms)) };

export function createThrottle(intervalMs: number, clock: Clock = realClock) {
	let chain: Promise<unknown> = Promise.resolve();
	let last = -Infinity;
	return function schedule<T>(task: () => Promise<T>): Promise<T> {
		const run = chain.then(async () => {
			const wait = last + intervalMs - clock.now();
			if (wait > 0) await clock.sleep(wait);
			last = clock.now();
			return task();
		});
		chain = run.catch(() => undefined);
		return run;
	};
}

/** Nominatim: at most one request per 1100 ms across the whole app process. */
export const nominatimThrottle = createThrottle(1100);
