import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { briefRoot } from '$lib/server/paths';
import { cacheDir } from '$lib/server/storage';
import { fail } from '$lib/server/http';
import { siteContext } from '$lib/server/external';

export const POST: RequestHandler = async ({ params, request }) => {
	try {
		const dir = cacheDir(briefRoot(), params.id);
		const body = JSON.parse(await request.text());
		const lat = Number(body?.point?.lat), lon = Number(body?.point?.lon);
		if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
			return json({ error: 'point required' }, { status: 400 });
		}
		return json(await siteContext({ lat, lon }, dir));
	} catch (e) { return fail(e); }
};
