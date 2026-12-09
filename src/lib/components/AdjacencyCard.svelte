<script lang="ts">
	import { LEVEL_LABEL, type AdjacencyRule } from '$lib/onboarding/program';
	let { rule, confirmed, onchange }: { rule: AdjacencyRule; confirmed: boolean; onchange: (v: boolean) => void } = $props();
</script>

<div class="card space-y-2 p-4" data-rule={rule.ruleId}>
	<p><strong>{rule.aLabel}</strong> {LEVEL_LABEL[rule.level]} <strong>{rule.bLabel}</strong></p>
	<p class="text-xs text-[#4b5058]">Dari: {rule.trigger}</p>
	<div role="radiogroup" aria-label="{rule.aLabel} dan {rule.bLabel}" class="flex gap-2 text-sm">
		<label class="choice relative flex-1 cursor-pointer px-3 py-2"><input class="sr-only-input" type="radio" name="adj-{rule.ruleId}" checked={confirmed} onchange={() => onchange(true)} /> setuju</label>
		<label class="choice relative flex-1 cursor-pointer px-3 py-2"><input class="sr-only-input" type="radio" name="adj-{rule.ruleId}" checked={!confirmed} onchange={() => onchange(false)} /> tidak perlu</label>
	</div>
</div>
