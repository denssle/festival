import { error, fail, redirect } from '@sveltejs/kit';
import { type Actions, type PageServerLoad } from './$types';
import { resolve } from '$app/paths';
import { t, type TranslationKey } from '$lib/i18n';
import {
	getHTTPCodeForChangeResult,
	getMessageForChangeResult,
	type ChangeResult
} from '$lib/models/updates/ChangeResult';
import {
	POLL_MANAGE_SCOPE as MANAGE_SCOPE,
	POLL_VOTE_SCOPE as VOTE_SCOPE,
	type StandardActionResult
} from '$lib/models/transferData/StandardResponse';
import { PollService, type PollVoteResult } from '$lib/services/poll.service';
import { parseVoteForm } from '$lib/services/poll.logic';
import type { Locale } from '$lib/i18n';

const VOTE_FAILURES: Record<Exclude<PollVoteResult, 'Success'>, { status: 404 | 409 | 422; key: TranslationKey }> = {
	'Not found': { status: 404, key: 'poll.error.notFound' },
	Closed: { status: 409, key: 'poll.error.closed' },
	Invalid: { status: 422, key: 'poll.error.voteInvalid' }
};

export const load: PageServerLoad = async ({ params, locals }) => {
	const user = locals.currentUser ?? null;
	// Teilnehmerkreis 'registered': jeder Angemeldete mit dem Link. Ohne Anmeldung leitet
	// hooks.server.ts schon vorher auf /login.
	const poll = await PollService.getPoll(params.poll_id);
	if (!poll) {
		throw error(404, t(locals.locale, 'poll.error.notFound'));
	}
	return {
		poll,
		currentUserId: user?.id ?? null,
		isOwner: user?.id === poll.owner.id
	};
};

function manageResult(locale: Locale, result: ChangeResult, successKey: TranslationKey): StandardActionResult {
	if (result === 'Success') {
		return { success: true, message: t(locale, successKey), scope: MANAGE_SCOPE };
	}
	return fail(getHTTPCodeForChangeResult(result), {
		success: false,
		message: getMessageForChangeResult(locale, result),
		scope: MANAGE_SCOPE
	});
}

export const actions: Actions = {
	vote: async ({ params, locals, request }): Promise<StandardActionResult> => {
		const user = locals.currentUser ?? null;
		if (!user) {
			return fail(401, { success: false, message: t(locals.locale, 'error.notAuthenticated'), scope: VOTE_SCOPE });
		}
		const answers = parseVoteForm((await request.formData()).entries());
		if (answers === null) {
			return fail(422, { success: false, message: t(locals.locale, 'poll.error.voteInvalid'), scope: VOTE_SCOPE });
		}
		const result = await PollService.vote(user.id, params.poll_id, answers);
		if (result === 'Success') {
			return { success: true, message: t(locals.locale, 'poll.saved'), scope: VOTE_SCOPE };
		}
		const failure = VOTE_FAILURES[result];
		return fail(failure.status, { success: false, message: t(locals.locale, failure.key), scope: VOTE_SCOPE });
	},

	close: async ({ params, locals }): Promise<StandardActionResult> => {
		const user = locals.currentUser ?? null;
		if (!user) {
			return fail(401, { success: false, message: t(locals.locale, 'error.notAuthenticated'), scope: MANAGE_SCOPE });
		}
		return manageResult(locals.locale, await PollService.closePoll(user.id, params.poll_id), 'poll.closedMsg');
	},

	reopen: async ({ params, locals }): Promise<StandardActionResult> => {
		const user = locals.currentUser ?? null;
		if (!user) {
			return fail(401, { success: false, message: t(locals.locale, 'error.notAuthenticated'), scope: MANAGE_SCOPE });
		}
		return manageResult(locals.locale, await PollService.reopenPoll(user.id, params.poll_id), 'poll.reopenedMsg');
	},

	delete: async ({ params, locals }): Promise<StandardActionResult> => {
		const user = locals.currentUser ?? null;
		if (!user) {
			return fail(401, { success: false, message: t(locals.locale, 'error.notAuthenticated'), scope: MANAGE_SCOPE });
		}
		const result = await PollService.deletePoll(user.id, params.poll_id);
		if (result === 'Success') {
			throw redirect(303, resolve('/poll'));
		}
		return manageResult(locals.locale, result, 'changeResult.success');
	}
};
