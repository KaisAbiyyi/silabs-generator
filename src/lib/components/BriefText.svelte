<script lang="ts">
	import { briefBlocks } from '$lib/onboarding/briefText';

	let { body, collapse = '' }: { body: string; /** Folds long lists behind this label. */ collapse?: string } = $props();
	const blocks = $derived(briefBlocks(body));
</script>

{#snippet list(items: string[])}
	<ul class="list-disc space-y-1 pl-5 marker:text-[#9aa09a]">{#each items as item}<li>{item}</li>{/each}</ul>
{/snippet}

<div class="space-y-3 leading-relaxed">
	{#each blocks as block}
		{#if block.kind === 'heading'}
			<h4 class="text-sm font-semibold text-[#4b5058]">{block.text}</h4>
		{:else if block.kind === 'quote'}
			<blockquote class="whitespace-pre-line border-l-2 border-[#b9d3ca] pl-3 [overflow-wrap:anywhere]">{block.text}</blockquote>
		{:else if block.kind === 'muted'}
			<p class="text-[#6b6f76]">{block.text}</p>
		{:else if block.kind === 'list'}
			{#if collapse && block.items.length > 4}
				<details>
					<summary class="cursor-pointer py-2 font-medium text-[var(--color-accent)]">{block.items.length} {collapse}</summary>
					<div class="pt-2">{@render list(block.items)}</div>
				</details>
			{:else}
				{@render list(block.items)}
			{/if}
		{:else if block.kind === 'table'}
			<div class="overflow-x-auto">
				<table class="w-full text-left text-sm">
					<thead><tr class="border-b border-[#d9d9d2] text-[#4b5058]">{#each block.head as cell}<th class="py-2 pr-3 font-medium">{cell}</th>{/each}</tr></thead>
					<tbody>{#each block.rows as row}<tr class="border-b border-[#eeeee8] last:border-0">{#each row as cell}<td class="py-2 pr-3 align-top">{cell}</td>{/each}</tr>{/each}</tbody>
				</table>
			</div>
		{:else}
			<p>{block.text}</p>
		{/if}
	{/each}
</div>
