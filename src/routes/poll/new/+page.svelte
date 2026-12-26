<script lang="ts">
	import FormMessage from '$lib/sharedComponents/FormMessage.svelte';
	import { tr } from '$lib/i18n/tr';
	import { MAX_LONG_TEXT_LENGTH, MAX_SHORT_TEXT_LENGTH } from '$lib/services/text-length.logic';
	import { MAX_POLL_DAYS, todayInAppTimeZone } from '$lib/services/poll.logic';
	import { resolve } from '$app/paths';
	import { enhance } from '$app/forms';
	import type { ActionData } from './$types';

	let { form }: { form: ActionData } = $props();

	const today = todayInAppTimeZone();

	// Drei leere Felder zum Start – reicht ohne JavaScript für die meisten Abstimmungen,
	// mit JavaScript lassen sich weitere hinzufügen. Die Schlüssel halten die Felder beim
	// Entfernen stabil (sonst rückten die Werte um eins auf).
	let nextKey = 3;
	let dayFields: number[] = $state([0, 1, 2]);

	function addDay() {
		if (dayFields.length < MAX_POLL_DAYS) {
			dayFields.push(nextKey++);
		}
	}

	function removeDay(key: number) {
		if (dayFields.length > 1) {
			dayFields = dayFields.filter((k) => k !== key);
		}
	}
</script>

<article>
	<h2>{tr('poll.new.create')}</h2>
	<section>
		<!-- use:enhance, damit bei einem Fehler die eingegebenen Tage stehen bleiben. -->
		<form method="POST" use:enhance>
			<label>
				{tr('poll.form.titleLabel')}
				<input
					name="title"
					maxlength={MAX_SHORT_TEXT_LENGTH}
					placeholder={tr('poll.form.title')}
					required
					data-testid="poll-title-input"
				/>
			</label>
			<label>
				{tr('poll.form.descriptionLabel')}
				<textarea name="description" maxlength={MAX_LONG_TEXT_LENGTH} placeholder={tr('poll.form.description')}
				></textarea>
			</label>

			<fieldset>
				<legend>{tr('poll.form.days')}</legend>
				<small>{tr('poll.form.daysHint', { max: MAX_POLL_DAYS })}</small>
				{#each dayFields as key, index (key)}
					<div class="day-row">
						<input type="date" name="day" min={today} data-testid="poll-day-input-{index}" />
						{#if dayFields.length > 1}
							<button type="button" class="link" onclick={() => removeDay(key)} aria-label={tr('poll.form.removeDay')}
								>✕</button
							>
						{/if}
					</div>
				{/each}
				{#if dayFields.length < MAX_POLL_DAYS}
					<button type="button" onclick={addDay} data-testid="poll-add-day">{tr('poll.form.addDay')}</button>
				{/if}
			</fieldset>

			<fieldset>
				<legend>{tr('poll.form.deadline')}</legend>
				<small>{tr('poll.form.deadlineHint')}</small>
				<div class="day-row">
					<input type="date" name="deadlineDate" min={today} data-testid="poll-deadline-date" />
					<input type="time" name="deadlineTime" data-testid="poll-deadline-time" />
				</div>
			</fieldset>

			<FormMessage message={form?.message} success={form?.success} testId="poll-form-message" />

			<button type="submit" data-testid="poll-save">{tr('form.save')}</button>
			<a class="button" href={resolve('/poll')}>{tr('form.back')}</a>
		</form>
	</section>
</article>

<style>
	label {
		display: block;
		margin-bottom: 0.75rem;
	}

	fieldset {
		margin-bottom: 1rem;
	}

	small {
		display: block;
		margin-bottom: 0.5rem;
	}

	.day-row {
		display: flex;
		gap: 0.5rem;
		align-items: center;
		margin-bottom: 0.5rem;
	}
</style>
