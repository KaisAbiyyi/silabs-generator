// AJV (draft 2020-12), every schema compiled once; allErrors:false.
import Ajv2020 from 'ajv/dist/2020.js';
import type { ErrorObject, ValidateFunction } from 'ajv';
import brief from './brief-v1.schema.json' with { type: 'json' };
import active from './brief-active-v1.schema.json' with { type: 'json' };
import profile from './occupant-profile-v1.schema.json' with { type: 'json' };
import site from './site-context-v1.schema.json' with { type: 'json' };
import program from './room-program-v1.schema.json' with { type: 'json' };
import programV2 from './room-program-v2.schema.json' with { type: 'json' };
import story from './owner-story-v1.schema.json' with { type: 'json' };
import summary from './brief-summary-v1.schema.json' with { type: 'json' };

export type SchemaId = 'brief-v1' | 'brief-active-v1' | 'occupant-profile-v1' | 'site-context-v1' | 'room-program-v1' | 'room-program-v2' | 'owner-story-v1' | 'brief-summary-v1';

const ajv = new Ajv2020({ allErrors: false, strict: false, multipleOfPrecision: 6 });
const compiled: Record<SchemaId, ValidateFunction> = {
	'brief-v1': ajv.compile(brief),
	'brief-active-v1': ajv.compile(active),
	'occupant-profile-v1': ajv.compile(profile),
	'site-context-v1': ajv.compile(site),
	'room-program-v1': ajv.compile(program),
	'room-program-v2': ajv.compile(programV2),
	'owner-story-v1': ajv.compile(story),
	'brief-summary-v1': ajv.compile(summary)
};

export type ValidationResult = { ok: true } | { ok: false; errors: ErrorObject[] };

export function validate(id: SchemaId, doc: unknown): ValidationResult {
	const fn = compiled[id];
	if (fn(doc)) return { ok: true };
	return { ok: false, errors: (fn.errors ?? []).slice(0, 5) };
}
