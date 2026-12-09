import { agentApi } from '$lib/server/agentApi';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = ({ request }) => agentApi('start-editor', request);
