// Plain Indonesian names for what the agent does, and for why a call was refused.
export const TOOL_LABELS: Record<string, string> = {
	read_brief: 'Brief dibaca',
	read_guide: 'Panduan desain dibaca',
	describe_scene: 'Model dibaca',
	describe_element: 'Elemen diperiksa',
	query_region: 'Elemen di satu area dicari',
	measure: 'Ukuran diukur',
	check_model: 'Model diperiksa',
	get_floor_plan: 'Denah lantai dibaca',
	render_view: 'Tampilan dipotret',
	edit_model: 'Rancangan diubah',
	model_ops: 'Bentuk 3D diubah',
	undo: 'Perubahan agent dibatalkan'
};

export const toolLabel = (tool: string) => TOOL_LABELS[tool] ?? tool;

export function outcomeLabel(outcome: 'ok' | 'rejected' | 'committed', code: string | null): string {
	if (outcome === 'ok') return 'selesai';
	if (outcome === 'committed') return 'tersimpan di model, tampilan gagal';
	if (code === 'PAUSED_BY_OWNER') return 'ditolak karena agent dijeda';
	return `tidak berhasil${code ? ` (${code})` : ''}`;
}
