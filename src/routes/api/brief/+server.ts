import { json } from '@sveltejs/kit';
import fs from 'node:fs';
import path from 'node:path';
import type { RequestHandler } from './$types';
import { briefRoot, repoRoot } from '$lib/server/paths';
import { createBrief, listBriefs, writePart } from '$lib/server/storage';
import { fail } from '$lib/server/http';
import { PERSONA_IDS, personaStory, type Persona } from '$lib/onboarding/personas';

export const GET: RequestHandler = () => json({ briefs: listBriefs(briefRoot()) });

export const POST: RequestHandler = async ({ request }) => {
	try {
		const text = await request.text();
		const body = text ? JSON.parse(text) : {};
		let persona: Persona | null = null;
		if (body.persona !== undefined) {
			if (!(PERSONA_IDS as readonly string[]).includes(body.persona)) return json({ error: 'unknown persona' }, { status: 400 });
			persona = JSON.parse(fs.readFileSync(path.join(repoRoot(), 'fixtures', 'personas', `${body.persona}.json`), 'utf8'));
		}
		const brief = createBrief(briefRoot());
		const story = persona && personaStory(persona, brief.briefId, brief.createdAt);
		if (story) writePart(briefRoot(), brief.briefId, 'story', story);
		return json({ brief, persona }, { status: 201 });
	} catch (e) {
		return fail(e);
	}
};
