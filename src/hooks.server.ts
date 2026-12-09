import type { ServerInit } from '@sveltejs/kit';
import { briefRoot } from '$lib/server/paths';

// Resolve the brief root once at start; a C: root in strict mode throws and stops the server (plan D10).
export const init: ServerInit = async () => {
	const root = briefRoot();
	console.log(`[silabs-generator] brief root: ${root}`);
};
