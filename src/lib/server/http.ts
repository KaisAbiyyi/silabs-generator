import { json } from '@sveltejs/kit';
import { StorageError } from './storage';

export function fail(e: unknown) {
	if (e instanceof StorageError) {
		return json(e.status === 422 && e.details ? { error: e.message, details: e.details } : { error: e.message }, { status: e.status });
	}
	if (e instanceof SyntaxError) return json({ error: 'invalid JSON body' }, { status: 400 });
	throw e;
}
