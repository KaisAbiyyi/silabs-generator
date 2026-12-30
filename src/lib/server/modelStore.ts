// The house model of a brief: <brief>/model.bomc, written whole or not at all (D12).
import fs from 'node:fs';
import path from 'node:path';
import { briefDir, renameWithRetry, StorageError } from './storage';

export const MODEL_FILE = 'model.bomc';
export const MAX_MODEL = 64 * 1024 * 1024;

const MAGIC = Buffer.from([0x42, 0x4f, 0x4d, 0x43, 0x0d, 0x0a, 0x1a, 0x0a]); // "BOMC\r\n\x1a\n"

/** BOMC 1.2 header: magic, then major and minor version as little-endian uint16. */
export function isModelHeader(bytes: Buffer): boolean {
	return bytes.length >= 32 && bytes.subarray(0, 8).equals(MAGIC) && bytes.readUInt16LE(8) === 1 && bytes.readUInt16LE(10) === 2;
}

export function writeModel(root: string, id: string, bytes: Buffer): { bytes: number } {
	const dir = briefDir(root, id);
	if (bytes.length > MAX_MODEL) throw new StorageError(413, 'model too large');
	if (!isModelHeader(bytes)) throw new StorageError(400, 'model must be a BOMC 1.2 file');
	const file = path.join(dir, MODEL_FILE);
	const tmp = `${file}.tmp`;
	try {
		fs.writeFileSync(tmp, bytes);
		renameWithRetry(tmp, file);
	} catch (e) {
		try { fs.rmSync(tmp, { force: true }); } catch { /* keep the original error */ }
		throw e;
	}
	return { bytes: bytes.length };
}

export function readModel(root: string, id: string): Buffer | null {
	const file = path.join(briefDir(root, id), MODEL_FILE);
	if (!fs.existsSync(file)) return null;
	if (fs.statSync(file).size > MAX_MODEL) throw new StorageError(413, 'model too large');
	return fs.readFileSync(file);
}
