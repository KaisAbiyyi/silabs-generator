// read_guide: the bundled guidance, one markdown file per topic (ported from addon_tools.py).
import fs from 'node:fs';
import path from 'node:path';
import { failure, type Reply } from './errors.mjs';

export function readGuide(folder: string, topic: unknown = null): Reply {
	const topics = fs.readdirSync(folder).filter((name) => name.endsWith('.md')).map((name) => name.slice(0, -3)).sort();
	const wanted = topic ?? 'index';
	if (typeof wanted !== 'string' || !topics.includes(wanted)) {
		return failure('NOT_FOUND', 'Unknown guide topic. Valid topics: ' + topics.join(', '));
	}
	return { ok: true, result: { topic: wanted, text: fs.readFileSync(path.join(folder, wanted + '.md'), 'utf8').replace(/\r\n/g, '\n') } };
}
