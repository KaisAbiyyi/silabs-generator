import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { briefRoot } from '$lib/server/paths';
import { activate } from '$lib/server/storage';
import { fail } from '$lib/server/http';

export const POST: RequestHandler = ({ params }) => {
	try { return json(activate(briefRoot(), params.id)); } catch (e) { return fail(e); }
};
