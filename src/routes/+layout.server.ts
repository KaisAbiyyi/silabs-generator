import { agentToken } from '$lib/server/agentApi';
import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = () => ({ agentToken });
