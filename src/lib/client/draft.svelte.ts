// Per-tab working state for the screens of one brief (persona pre-fill, stage-1 answers in progress,
// stage-2 inputs in progress). The saved JSON parts on disk stay the source of truth (plan D3).
import type { Answers } from '$lib/onboarding/questions';
import type { Persona } from '$lib/onboarding/personas';

export interface Draft {
	briefId: string;
	persona: Persona | null;
	answers: Answers;
	path: 'quick' | 'full';
}

const key = (id: string) => `silabs-draft:${id}`;

export function loadDraft(briefId: string): Draft {
	if (typeof sessionStorage !== 'undefined') {
		const raw = sessionStorage.getItem(key(briefId));
		if (raw) { try { return JSON.parse(raw) as Draft; } catch { /* fall through */ } }
	}
	return { briefId, persona: null, answers: {}, path: 'quick' };
}

export function saveDraft(d: Draft): void {
	if (typeof sessionStorage !== 'undefined') sessionStorage.setItem(key(d.briefId), JSON.stringify(d));
}

export function briefIdFromUrl(url: URL): string | null {
	const id = url.searchParams.get('brief');
	return id && /^b-\d{8}-\d{6}-[0-9a-f]{4}$/.test(id) ? id : null;
}

export async function api<T = unknown>(method: string, url: string, body?: unknown): Promise<T> {
	const res = await fetch(url, {
		method,
		headers: body !== undefined ? { 'content-type': 'application/json' } : undefined,
		body: body !== undefined ? JSON.stringify(body) : undefined
	});
	if (!res.ok) {
		let msg = `${res.status}`;
		try { const j = await res.json(); msg = j.error ?? msg; } catch { /* ignore */ }
		throw new Error(msg);
	}
	return (res.status === 204 ? null : await res.json()) as T;
}
