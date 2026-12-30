<script lang="ts">
	import { AGENT_LABELS, type AgentId } from '$lib/agents';
	let { agent }: { agent: AgentId } = $props();
</script>

<div class="card space-y-3 p-5" data-testid="agent-panel" role="status">
	<p>{AGENT_LABELS[agent]} sedang bekerja di jendela terminal baru. Lihat hasilnya di Editor.</p>
	<a class="btn btn-primary" href="http://127.0.0.1:5175" target="_blank" rel="noopener">Buka Editor Sibambo</a>
</div>
