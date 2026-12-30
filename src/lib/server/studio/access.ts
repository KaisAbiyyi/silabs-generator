// Who may talk to this server: only pages served by SILABS itself, over loopback, on whatever port it runs.
import { createHash, timingSafeEqual } from 'node:crypto';

const LOOPBACK = new Set(['127.0.0.1', 'localhost', '[::1]']);

export function requestHost(request: Request): string {
	return request.headers.get('host') ?? new URL(request.url).host;
}

/** Rejects a Host that is not loopback, which also stops DNS rebinding. */
export function isLoopbackRequest(request: Request): boolean {
	try {
		return LOOPBACK.has(new URL(`http://${requestHost(request)}`).hostname);
	} catch {
		return false;
	}
}

export function isSameOrigin(request: Request): boolean {
	const origin = request.headers.get('origin');
	if (!origin || !isLoopbackRequest(request)) return false;
	try {
		const url = new URL(origin);
		return url.protocol === 'http:' && url.host === requestHost(request);
	} catch {
		return false;
	}
}

/** Constant-time comparison of two secrets of any length. */
export function sameSecret(given: string | null | undefined, expected: string): boolean {
	const digest = (value: string) => createHash('sha256').update(value).digest();
	return timingSafeEqual(digest(given ?? ''), digest(expected)) && typeof given === 'string';
}
