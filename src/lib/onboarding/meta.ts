export const APP = { name: 'silabs-generator', version: '0.1.0' } as const;
export const DATA_CLASS = 'dummy' as const;

/** ISO timestamp with +07:00 offset (Asia/Jakarta wall time). */
export function jakartaIso(d: Date = new Date()): string {
	const t = new Date(d.getTime() + 7 * 3600 * 1000);
	return t.toISOString().replace(/\.\d{3}Z$/, '+07:00');
}

/** YYYYMMDD-HHMMSS in Asia/Jakarta wall time. */
export function jakartaStamp(d: Date = new Date()): string {
	const iso = jakartaIso(d);
	return iso.slice(0, 10).replace(/-/g, '') + '-' + iso.slice(11, 19).replace(/:/g, '');
}
