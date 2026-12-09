import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { ExternalError, nominatimSearch } from '$lib/server/external';

export const GET: RequestHandler = async ({ url }) => {
	const q = (url.searchParams.get('q') ?? '').trim();
	if (q.length < 2 || q.length > 200) return json({ error: 'query must be 2–200 characters' }, { status: 400 });
	try {
		return json({ results: await nominatimSearch(q) });
	} catch (e) {
		if (e instanceof ExternalError && (e.status === 429 || e.status === 403)) return json({ error: 'rate-limited' }, { status: 429 });
		return json({ error: 'search-failed' }, { status: 502 });
	}
};
