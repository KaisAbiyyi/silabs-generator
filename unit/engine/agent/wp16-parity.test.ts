import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import schema from '../../../src/lib/engine/arch/schemas/model-ops.schema.json';

// The Editor test also checked UI senders (ModelingPanel, drawing tools). SILABS has no
// modelling UI, so only the agent-schema to kernel-protocol half of the parity remains.

const root = join(import.meta.dir, '../../../src/lib/engine');
const read = (file: string) => readFileSync(join(root, file), 'utf8');
const sorted = (values: Iterable<string>) => [...new Set(values)].sort();

test('WP16 core action parity: the agent schema and the kernel protocol name the same actions', () => {
	const mcp = schema.$defs.modelAction.oneOf.map((v) => v.properties.type.const);
	const protocol = read('authoring/protocol.ts').split('export type ModelAction =')[1]!.split('export type AuthoringCommand')[0]!;
	const core = sorted([...protocol.matchAll(/\|\s*\{\s*type:\s*([^;\n}]+)/g)].flatMap((m) => [...m[1]!.matchAll(/'([^']+)'/g)].map((x) => x[1]!)));
	expect(core).toEqual(sorted(mcp));
});
