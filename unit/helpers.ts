import fs from 'node:fs';
import path from 'node:path';

const BASE = path.join(process.cwd(), '.e2e-briefs', 'unit');
export function tempRoot(name: string): string {
	const d = path.join(BASE, `${name}-${process.pid}-${Math.random().toString(16).slice(2, 8)}`);
	fs.mkdirSync(d, { recursive: true });
	return d;
}
