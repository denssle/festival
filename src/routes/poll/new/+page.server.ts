import { type Actions, fail, redirect } from '@sveltejs/kit';
import { resolve } from '$app/paths';
import { t, type TranslationKey } from '$lib/i18n';
import type { StandardActionResult } from '$lib/models/transferData/StandardResponse';
import { PollService } from '$lib/services/poll.service';
import {
	MAX_POLL_DAYS,
	parseDeadline,
	parsePollDays,
	type PollDaysError,
	todayInAppTimeZone
} from '$lib/services/poll.logic';
import { findTooLongField, POLL_TEXT_LIMITS } from '$lib/services/text-length.logic';

const DAY_ERRORS: Record<PollDaysError, TranslationKey> = {
	none: 'poll.error.daysNone',
	invalid: 'poll.error.daysInvalid',
	past: 'poll.error.daysPast',
	tooMany: 'poll.error.daysTooMany'
};

export const actions: Actions = {
	default: async ({ locals, request }): Promise<StandardActionResult> => {
		const user = locals.currentUser ?? null;
		if (!user) {
			throw redirect(302, resolve('/login'));
		}

		const values = await request.formData();
		const title = String(values.get('title') ?? '').trim();
		const description = String(values.get('description') ?? '').trim();
		if (!title) {
			return fail(400, { success: false, message: t(locals.locale, 'poll.error.titleRequired') });
		}
		const tooLong = findTooLongField({ title, description }, POLL_TEXT_LIMITS);
		if (tooLong) {
			return fail(422, { success: false, message: t(locals.locale, 'error.inputTooLong', { max: tooLong.max }) });
		}

		const days = parsePollDays(values.getAll('day').map(String), todayInAppTimeZone());
		if (!days.ok) {
			return fail(days.reason === 'none' ? 400 : 422, {
				success: false,
				message: t(locals.locale, DAY_ERRORS[days.reason], { max: MAX_POLL_DAYS })
			});
		}

		const deadline = parseDeadline(String(values.get('deadlineDate') ?? ''), String(values.get('deadlineTime') ?? ''));
		if (!deadline.ok) {
			const key = deadline.reason === 'past' ? 'poll.error.deadlinePast' : 'poll.error.deadlineInvalid';
			return fail(422, { success: false, message: t(locals.locale, key) });
		}

		const pollId = await PollService.createPoll(user.id, {
			title,
			description,
			days: days.days,
			deadline: deadline.deadline
		});
		redirect(302, resolve('/poll/[poll_id]', { poll_id: pollId }));
	}
};
