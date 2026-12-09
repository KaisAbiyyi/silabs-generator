<script lang="ts">
	let { text }: { text: string } = $props();
</script>

<details class="text-sm text-[#4b5058]">
	<summary class="tap inline-flex cursor-pointer items-center text-[var(--color-accent)]">Kenapa kami tanya ini?</summary>
	<p class="mt-1">{text}</p>
</details>
