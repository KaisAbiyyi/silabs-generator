<script lang="ts">
	import '../app.css';
	import { page } from '$app/state';
	import { onMount } from 'svelte';
	let { children } = $props();
	// Marker for automated tests: set once the client has hydrated.
	onMount(() => { document.documentElement.dataset.hydrated = '1'; });
</script>

<!-- The studio is one full-window tool; the onboarding pages keep their narrow column. -->
{#if page.route.id === '/studio'}
	{@render children()}
{:else}
	<div class="min-h-screen">
		<header class="border-b border-[#e6e6df] bg-white">
			<div class="mx-auto flex max-w-[960px] items-center justify-between px-4 py-3">
				<a href="/" class="font-semibold text-[var(--color-accent)]">SILABS · Onboarding</a>
				<span class="rounded-full bg-[#fff4e0] px-3 py-1 text-xs text-[var(--color-warning)]">Prototype · data contoh</span>
			</div>
		</header>
		<main class="mx-auto max-w-[960px] px-4 py-6">
			{@render children()}
		</main>
	</div>
{/if}
