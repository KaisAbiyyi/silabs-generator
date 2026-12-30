import { expect, test } from 'bun:test';
import { briefBlocks, splitItem } from '../src/lib/onboarding/briefText';
import { currentStep, groupActivity } from '../src/lib/studio/progress';

test('summary text becomes blocks, and the owner\'s words stay as written', () => {
	expect(briefBlocks('**Tentang rumah:**\n> Teduh **sekali**\n>\n> <b>luas</b>')).toEqual([
		{ kind: 'heading', text: 'Tentang rumah' }, { kind: 'quote', text: 'Teduh **sekali**\n\n<b>luas</b>' }
	]);
	expect(briefBlocks('_Belum diketahui._')).toEqual([{ kind: 'muted', text: 'Belum diketahui.' }]);
	expect(briefBlocks('| Ruang | Jumlah | Catatan |\n| --- | --- | --- |\n| Dapur | 1 |  |\n\nJumlah lantai: 1\n- a\n- b')).toEqual([
		{ kind: 'table', head: ['Ruang', 'Jumlah'], rows: [['Dapur', '1']] }, { kind: 'text', text: 'Jumlah lantai: 1' }, { kind: 'list', items: ['a', 'b'] }
	]);
	expect(splitItem('5. Program ruang\nisi\nlagi')).toEqual({ title: '5. Program ruang', body: 'isi\nlagi' });
});

test('progress follows the newest call that worked, and repeats are grouped', () => {
	const call = (tool: string, outcome: 'ok' | 'rejected' = 'ok') => ({ key: tool, at: 0, tool, outcome, code: null });
	expect(currentStep([])).toBeNull();
	expect(currentStep([call('describe_scene'), call('edit_model', 'rejected'), call('read_brief')])).toBe(0);
	expect(groupActivity([call('render_view'), call('render_view'), call('model_ops')]).map((g) => [g.tool, g.count])).toEqual([['render_view', 2], ['model_ops', 1]]);
});
