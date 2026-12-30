<script lang="ts">
	const AGENT_LINE = "Pakai MCP server silabs. Panggil read_brief('narrative') lalu desain rumah sesuai brief.";
	let copied = $state(false);

	async function copy() {
		try { await navigator.clipboard.writeText(AGENT_LINE); copied = true; } catch { copied = false; }
	}
</script>

<details class="card space-y-3 p-5">
	<summary class="cursor-pointer font-semibold">Jalankan agent sendiri</summary>
	<p class="text-sm">Buka terminal di folder <code>.silabs/playground</code> di dalam folder SILABS, jalankan <code>claude</code> atau <code>agy</code>, lalu ketik kalimat di bawah. Studio harus tetap terbuka. Agent MCP lain perlu disambungkan sendiri (lihat README).</p>
	<code class="block rounded-[12px] bg-[#f0f0ea] p-3" data-testid="agent-line">{AGENT_LINE}</code>
	<button type="button" class="btn btn-ghost" onclick={copy}>Salin kalimat</button>
	{#if copied}<span class="text-sm text-[var(--color-accent)]" role="status">Tersalin.</span>{/if}
</details>
