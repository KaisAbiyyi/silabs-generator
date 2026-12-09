<script lang="ts">
	const AGENT_LINE = 'Panggil read_brief() lalu desain rumah sesuai brief.';
	let copied = $state(false);

	async function copy() {
		try { await navigator.clipboard.writeText(AGENT_LINE); copied = true; } catch { copied = false; }
	}
</script>

<details class="card space-y-3 p-5">
	<summary class="cursor-pointer font-semibold">Pakai agent lain (Codex / Antigravity)</summary>
	<p class="text-sm">Ketik kalimat ini di agent desain yang sudah tersambung ke Sibambo:</p>
	<code class="block rounded-[12px] bg-[#f0f0ea] p-3" data-testid="agent-line">{AGENT_LINE}</code>
	<button type="button" class="btn btn-ghost" onclick={copy}>Salin kalimat</button>
	{#if copied}<span class="text-sm text-[var(--color-accent)]" role="status">Tersalin.</span>{/if}
</details>
