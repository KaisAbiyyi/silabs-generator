// Turns the text of one summary section into blocks a page can lay out. It only knows the small
// Markdown that designBrief.ts writes; anything else stays plain text, and nothing becomes HTML.
export type BriefBlock =
	| { kind: 'heading' | 'muted' | 'text' | 'quote'; text: string }
	| { kind: 'list'; items: string[] }
	| { kind: 'table'; head: string[]; rows: string[][] };

const cells = (line: string) => line.replace(/^\|\s?|\s?\|$/g, '').split('|').map((cell) => cell.trim());

export function briefBlocks(body: string): BriefBlock[] {
	const blocks: BriefBlock[] = [];
	const lines = body.split('\n');
	for (let i = 0; i < lines.length; i++) {
		const line = lines[i];
		const last = blocks.at(-1);
		if (!line.trim()) continue;
		if (line.startsWith('>')) {
			// The owner's own words: shown as written, empty lines included.
			const quoted = [line];
			while (lines[i + 1]?.startsWith('>')) quoted.push(lines[++i]);
			blocks.push({ kind: 'quote', text: quoted.map((row) => row.replace(/^> ?/, '')).join('\n') });
		} else if (line.startsWith('- ')) {
			if (last?.kind === 'list') last.items.push(line.slice(2));
			else blocks.push({ kind: 'list', items: [line.slice(2)] });
		} else if (line.startsWith('| ') && lines[i + 1]?.startsWith('| ---')) {
			const head = cells(line);
			const rows: string[][] = [];
			i++;
			while (lines[i + 1]?.startsWith('|')) rows.push(cells(lines[++i]));
			// A column nobody filled in (often Catatan) is noise.
			const used = head.map((_, column) => rows.some((row) => row[column]));
			const keep = (row: string[]) => row.filter((_, column) => used[column]);
			blocks.push({ kind: 'table', head: keep(head), rows: rows.map(keep) });
		} else {
			const heading = /^\*\*(.+?):?\*\*$/.exec(line);
			const muted = /^_(.+)_$/.exec(line);
			blocks.push(heading ? { kind: 'heading', text: heading[1] } : muted ? { kind: 'muted', text: muted[1] } : { kind: 'text', text: line });
		}
	}
	return blocks;
}

/** A summary item's text is "<n>. <title>\n<body>". */
export function splitItem(text: string): { title: string; body: string } {
	const end = text.indexOf('\n');
	return end < 0 ? { title: text, body: '' } : { title: text.slice(0, end), body: text.slice(end + 1) };
}
