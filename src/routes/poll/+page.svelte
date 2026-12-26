<script lang="ts">
	import { tr } from '$lib/i18n/tr';
	import { resolve } from '$app/paths';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<article>
	<h2>{tr('poll.heading')}</h2>
	<p>{tr('poll.intro')}</p>

	<section>
		<h3>{tr('poll.mine')}</h3>
		{#if data.polls.length > 0}
			<ul data-testid="my-polls">
				{#each data.polls as poll (poll.id)}
					<li>
						<a href={resolve('/poll/[poll_id]', { poll_id: poll.id })}>{poll.title}</a>
						{#if poll.closed}
							<span class="badge">{tr('poll.closedBadge')}</span>
						{/if}
					</li>
				{/each}
			</ul>
		{:else}
			<p data-testid="my-polls-empty">{tr('poll.mineEmpty')}</p>
		{/if}
	</section>

	<section>
		<h3>{tr('poll.new.section')}</h3>
		<a class="button" href={resolve('/poll/new')} data-testid="poll-new">{tr('poll.new.create')}</a>
	</section>
</article>

<style>
	.badge {
		background: var(--light-green);
		color: var(--dark-gray);
		padding: 2px 6px;
		border-radius: 4px;
		font-size: 0.8rem;
		margin-left: 0.5rem;
	}
</style>
