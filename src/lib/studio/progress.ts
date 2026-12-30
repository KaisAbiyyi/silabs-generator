// Where the agent is, worked out only from the tools it called. SILABS cannot see the agent's chat,
// so it never claims that the house is finished.
import type { StudioActivity } from './types';

export const STEPS = ['Membaca brief', 'Menyusun denah', 'Membentuk 3D', 'Memeriksa hasil'] as const;

const STEP_OF: Record<string, number> = {
	read_brief: 0, read_guide: 0,
	edit_model: 1,
	model_ops: 2,
	check_model: 3, render_view: 3, get_floor_plan: 3, measure: 3
};
export const QUIET_MS = 4 * 60_000;

export const stepOf = (tool: string): number | null => STEP_OF[tool] ?? null;

/** The step of the newest successful call; `activity` is newest first. */
export function currentStep(activity: readonly StudioActivity[]): number | null {
	for (const item of activity) {
		const step = item.outcome === 'rejected' ? null : stepOf(item.tool);
		if (step !== null) return step;
	}
	return null;
}

export type ActivityGroup = StudioActivity & { count: number };

/** Runs of the same call with the same outcome become one row. */
export function groupActivity(activity: readonly StudioActivity[]): ActivityGroup[] {
	const groups: ActivityGroup[] = [];
	for (const item of activity) {
		const last = groups.at(-1);
		if (last && last.tool === item.tool && last.outcome === item.outcome && last.code === item.code) last.count++;
		else groups.push({ ...item, count: 1 });
	}
	return groups;
}

export function quietFor(ms: number): string {
	const minutes = Math.floor(ms / 60_000);
	return minutes < 1 ? 'baru saja' : `${minutes} menit lalu`;
}
