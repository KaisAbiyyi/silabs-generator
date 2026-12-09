<script lang="ts">
	let { onskip, label = 'Lewati' }: { onskip: () => void; label?: string } = $props();
</script>

<button type="button" class="tap px-3 text-[var(--color-accent)] underline underline-offset-4" onclick={onskip}>{label}</button>
