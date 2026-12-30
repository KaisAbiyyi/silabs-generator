// The one private file the stdio MCP process reads to find this server: its loopback address and the
// random secret of this server start. It is never printed, logged or sent to a browser.
import fs from 'node:fs';
import path from 'node:path';
import { renameWithRetry } from '../storage';

export function writeRunFile(file: string, info: { url: string; secret: string; pid: number }): void {
	fs.mkdirSync(path.dirname(file), { recursive: true });
	const temporary = `${file}.${process.pid}.tmp`;
	fs.writeFileSync(temporary, JSON.stringify(info), { mode: 0o600 });
	renameWithRetry(temporary, file);
}
