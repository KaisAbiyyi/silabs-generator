import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { briefRoot } from '$lib/server/paths';
import { deleteBrief, readBrief } from '$lib/server/storage';
import { fail } from '$lib/server/http';

export const GET: RequestHandler = ({ params }) => {
	try { return json(readBrief(briefRoot(), params.id)); } catch (e) { return fail(e); }
};

export const DELETE: RequestHandler = ({ params }) => {
	try { deleteBrief(briefRoot(), params.id); return new Response(null, { status: 204 }); } catch (e) { return fail(e); }
};
