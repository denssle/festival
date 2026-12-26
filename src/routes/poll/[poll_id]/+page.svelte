<script lang="ts">
	import FormMessage from '$lib/sharedComponents/FormMessage.svelte';
	import RichText from '$lib/sharedComponents/RichText.svelte';
	import QuestionDialog from '$lib/sharedComponents/QuestionDialog.svelte';
	import type { QuestionDialogData } from '$lib/models/dialogData/QuestionDialogData';
	import { POLL_MANAGE_SCOPE, POLL_VOTE_SCOPE } from '$lib/models/transferData/StandardResponse';
	import { ANSWERS, type Answer } from '$lib/models/Answer';
	import type { TranslationKey } from '$lib/i18n';
	import { currentLocale, tr } from '$lib/i18n/tr';
	import { bestOptionIds, tallyVotes, ANSWER_FIELD_PREFIX } from '$lib/services/poll.logic';
	import { formatDateTime, formatDay } from '$lib/utils/date.util';
	import { resolve } from '$app/paths';
	import { enhance } from '$app/forms';
	import { page } from '$app/state';
	import { tick } from 'svelte';
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	let poll = $derived(data.poll);
	let myAnswers: Record<string, Answer> = $derived(
		poll.voters.find((voter) => voter.id === data.currentUserId)?.answers ?? {}
	);
	let tallies = $derived(
		tallyVotes(
			poll.options.map((option) => option.id),
			poll.voters.flatMap((voter) =>
				Object.entries(voter.answers).map(([PollOptionId, answer]) => ({ PollOptionId, answer }))
			)
		)
	);
	let best = $derived(new Set(bestOptionIds(tallies)));

	const ANSWER_LABELS: Record<Answer, TranslationKey> = {
		yes: 'poll.answer.yes',
		maybe: 'poll.answer.maybe',
		no: 'poll.answer.no'
	};
	const ANSWER_SYMBOLS: Record<Answer, string> = { yes: '✓', maybe: '?', no: '✗' };

	// Teilen: die Adresse dieser Seite, wie der Browser sie sieht.
	let shareUrl = $derived(page.url.href);
	let copied = $state(false);
	async function copyLink() {
		try {
			await navigator.clipboard.writeText(shareUrl);
			copied = true;
			setTimeout(() => (copied = false), 2000);
		} catch {
			// Ohne Zugriff auf die Zwischenablage (z. B. http) bleibt das Feld zum Markieren.
			copied = false;
		}
	}

	let deleteForm: HTMLFormElement | undefined = $state();
	let deleteDialogData: QuestionDialogData = $state({
		showDialog: false,
		dialog: undefined,
		questionText: tr('poll.deleteConfirm'),
		answerYes: false
	});

	async function askDelete() {
		deleteDialogData.answerYes = false;
		deleteDialogData.showDialog = true;
		await tick();
		const dialog = deleteDialogData.dialog;
		if (!dialog) {
			console.error('no dialog');
			return;
		}
		const onClose = () => {
			dialog.removeEventListener('close', onClose);
			if (deleteDialogData.answerYes) {
				deleteForm?.requestSubmit();
			}
		};
		dialog.addEventListener('close', onClose);
	}

	let deadlinePassed = $derived(poll.deadline !== null && new Date(poll.deadline).getTime() <= Date.now());
</script>

<QuestionDialog bind:questionDialogData={deleteDialogData} testId="poll-delete-dialog" />

<article>
	<header>
		<h1 data-testid="poll-title">{poll.title}</h1>
		<RichText text={tr('poll.byAuthor')}>
			{#snippet author()}<a href={resolve('/user/[user_id]', { user_id: poll.owner.id })}>{poll.owner.nickname}</a
				>{/snippet}
		</RichText>
		{#if poll.description}
			<p class="description">{poll.description}</p>
		{/if}
		{#if poll.closed}
			<p class="closed" data-testid="poll-closed-info">{tr('poll.closedInfo')}</p>
		{:else if poll.deadline}
			<p data-testid="poll-deadline">
				{tr('poll.deadline', { date: formatDateTime(poll.deadline, currentLocale(), 'long') })}
			</p>
		{/if}

		{#if data.isOwner}
			<div class="owner-actions">
				{#if !poll.closedAt && !poll.closed}
					<form method="POST" action="?/close" use:enhance>
						<button type="submit" data-testid="poll-close">{tr('poll.close')}</button>
					</form>
				{:else if poll.closedAt && !deadlinePassed}
					<form method="POST" action="?/reopen" use:enhance>
						<button type="submit" data-testid="poll-reopen">{tr('poll.reopen')}</button>
					</form>
				{/if}
				<form method="POST" action="?/delete" use:enhance bind:this={deleteForm}>
					<button type="button" class="danger" data-testid="poll-delete" onclick={askDelete}>{tr('poll.delete')}</button
					>
				</form>
			</div>
		{/if}
		{#if form?.scope === POLL_MANAGE_SCOPE}
			<FormMessage message={form?.message} success={form?.success} testId="poll-manage-message" />
		{/if}
	</header>

	<section class="share">
		<label>
			{tr('poll.share')}
			<span class="share-row">
				<input
					type="text"
					readonly
					value={shareUrl}
					data-testid="poll-share-url"
					onfocus={(e) => e.currentTarget.select()}
				/>
				<button type="button" onclick={copyLink} data-testid="poll-share-copy"
					>{copied ? tr('poll.share.copied') : tr('poll.share.copy')}</button
				>
			</span>
		</label>
	</section>

	{#if !poll.closed}
		<section>
			<h3>{tr('poll.yourAnswers')}</h3>
			<!-- reset: false – sonst setzt enhance die Auswahl nach dem Speichern auf den Stand
			     beim ersten Rendern zurück, bevor die neuen Daten da sind. -->
			<form
				method="POST"
				action="?/vote"
				use:enhance={() =>
					async ({ update }) =>
						update({ reset: false })}
			>
				{#each poll.options as option (option.id)}
					<fieldset class="vote-row">
						<legend>{formatDay(option.day, currentLocale())}</legend>
						{#each ANSWERS as answer (answer)}
							<label class="answer answer-{answer}">
								<input
									type="radio"
									name="{ANSWER_FIELD_PREFIX}{option.id}"
									value={answer}
									checked={myAnswers[option.id] === answer}
									data-testid="poll-answer-{option.day}-{answer}"
								/>
								{tr(ANSWER_LABELS[answer])}
							</label>
						{/each}
					</fieldset>
				{/each}
				{#if form?.scope === POLL_VOTE_SCOPE}
					<FormMessage message={form?.message} success={form?.success} testId="poll-vote-message" />
				{/if}
				<button type="submit" data-testid="poll-submit">{tr('poll.submit')}</button>
			</form>
		</section>
	{/if}

	<section>
		<h3>{tr('poll.results')}</h3>
		<div class="table-scroll">
			<table data-testid="poll-results">
				<thead>
					<tr>
						<th scope="col">{tr('poll.participant')}</th>
						{#each poll.options as option (option.id)}
							<th scope="col" class:best={best.has(option.id)}>
								{formatDay(option.day, currentLocale())}
								{#if best.has(option.id)}
									<span class="badge" data-testid="poll-best-{option.day}">{tr('poll.best')}</span>
								{/if}
							</th>
						{/each}
					</tr>
				</thead>
				<tbody>
					{#each poll.voters as voter (voter.id)}
						<tr class:me={voter.id === data.currentUserId}>
							<th scope="row"><a href={resolve('/user/[user_id]', { user_id: voter.id })}>{voter.nickname}</a></th>
							{#each poll.options as option (option.id)}
								{@const answer = voter.answers[option.id]}
								<td
									class={answer ? `answer-${answer}` : ''}
									data-testid="poll-cell-{voter.nickname}-{option.day}"
									title={answer ? tr(ANSWER_LABELS[answer]) : ''}
								>
									{answer ? ANSWER_SYMBOLS[answer] : '–'}
								</td>
							{/each}
						</tr>
					{:else}
						<tr>
							<td colspan={poll.options.length + 1} data-testid="poll-no-votes">{tr('poll.noVotes')}</td>
						</tr>
					{/each}
				</tbody>
				{#if poll.voters.length > 0}
					<tfoot>
						<tr>
							<th scope="row">{tr('poll.total')}</th>
							{#each poll.options as option (option.id)}
								{@const tally = tallies[option.id]}
								<td data-testid="poll-total-{option.day}">✓ {tally.yes} · ? {tally.maybe} · ✗ {tally.no}</td>
							{/each}
						</tr>
					</tfoot>
				{/if}
			</table>
		</div>
	</section>
</article>

<style>
	.description {
		font-style: italic;
	}

	.closed {
		font-weight: bold;
	}

	.owner-actions {
		display: flex;
		gap: 0.5rem;
		flex-wrap: wrap;
		margin: 0.5rem 0;
	}

	.danger {
		background-color: var(--red);
	}

	.share-row {
		display: flex;
		gap: 0.5rem;
	}

	.share-row input {
		flex: 1;
		min-width: 0;
	}

	.vote-row {
		display: flex;
		flex-wrap: wrap;
		gap: 1rem;
		margin-bottom: 0.5rem;
	}

	.table-scroll {
		overflow-x: auto;
	}

	table {
		border-collapse: collapse;
	}

	th,
	td {
		padding: 0.4rem 0.6rem;
		text-align: center;
		border-bottom: 1px solid var(--light-green);
		white-space: nowrap;
	}

	/* Spaltenköpfe dürfen umbrechen (Wochentag über Datum), sonst passen kaum drei Tage. */
	thead th {
		white-space: normal;
		min-width: 6rem;
	}

	tbody th,
	tfoot th {
		text-align: left;
	}

	/* Nur Rand und Badge färben: Orange auf Hellgrün ist kaum lesbar. */
	th.best {
		box-shadow: inset 0 -4px var(--light-green);
	}

	tr.me th {
		font-weight: bold;
	}

	td.answer-yes {
		color: var(--light-green);
		font-weight: bold;
		font-size: 1.2rem;
	}

	td.answer-maybe {
		font-weight: bold;
	}

	td.answer-no {
		color: var(--red);
		font-size: 1.2rem;
	}

	.badge {
		display: inline-block;
		margin-top: 0.25rem;
		padding: 1px 6px;
		border-radius: 4px;
		background: var(--light-green);
		color: var(--dark-gray);
		font-size: 0.75rem;
		font-weight: normal;
	}
</style>
