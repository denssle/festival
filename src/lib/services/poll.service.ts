import { Op, type Transaction, UniqueConstraintError } from 'sequelize';
import { sequelize } from '$lib/db/sequelize';
import { Poll } from '$lib/db/model/poll';
import { PollOption } from '$lib/db/model/pollOption';
import { PollVote } from '$lib/db/model/pollVote';
import { User } from '$lib/db/model/user';
import type { Answer } from '$lib/models/Answer';
import type { ChangeResult } from '$lib/models/updates/ChangeResult';
import type { PollListEntry, PollView, PollVoter } from '$lib/models/transferData/PollTransferData';
import { isChangeAllowed } from '$lib/services/festival-event.logic';
import { isPollClosed } from '$lib/services/poll.logic';

export interface NewPoll {
	title: string;
	description: string;
	/** Bereits geprüft und sortiert (`parsePollDays`). */
	days: string[];
	deadline: Date | null;
}

/**
 * Ergebnis einer Stimmabgabe. Eigener Typ statt `ChangeResult`, weil „geschlossen“ dort
 * keinen passenden Wert hat: Es ist weder fehlende Berechtigung noch fehlende Daten.
 */
export type PollVoteResult = 'Success' | 'Not found' | 'Closed' | 'Invalid';

/**
 * Terminabstimmung, Stufe 1 (Tage). Teilnehmen darf jeder angemeldete Nutzer mit dem Link
 * (`audience: 'registered'`); ändern, schließen und löschen nur der Ersteller.
 */
export class PollService {
	static async createPoll(ownerId: string, poll: NewPoll): Promise<string> {
		const pollId = crypto.randomUUID();
		try {
			// Abstimmung und Tage atomar – eine Abstimmung ohne Tage soll es nicht geben.
			await sequelize.transaction(async (transaction) => {
				await Poll.create(
					{
						id: pollId,
						title: poll.title,
						description: poll.description || null,
						ownerId,
						deadline: poll.deadline
					},
					{ transaction }
				);
				await PollOption.bulkCreate(
					poll.days.map((day) => ({ id: crypto.randomUUID(), PollId: pollId, day })),
					{ transaction }
				);
			});
			return pollId;
		} catch (error) {
			console.error('Fehler beim Anlegen der Abstimmung:', error);
			throw error;
		}
	}

	/** Die Abstimmung samt Tagen und Antworten, oder `null`, wenn es sie nicht gibt. */
	static async getPoll(pollId: string, now: number = Date.now()): Promise<PollView | null> {
		try {
			const poll = await Poll.findByPk(pollId, {
				include: [{ model: User, as: 'owner', attributes: ['id', 'nickname'] }]
			});
			if (!poll) {
				return null;
			}
			const options = await PollOption.findAll({ where: { PollId: pollId }, order: [['day', 'ASC']] });
			const votes = await PollVote.findAll({
				where: { PollOptionId: { [Op.in]: options.map((option) => option.dataValues.id) } },
				include: [{ model: User, as: 'User', attributes: ['id', 'nickname'] }]
			});

			const voters = new Map<string, PollVoter>();
			for (const vote of votes) {
				const user = vote.dataValues.User?.dataValues;
				if (!user) {
					continue;
				}
				const voter = voters.get(user.id) ?? { id: user.id, nickname: user.nickname, answers: {} };
				voter.answers[vote.dataValues.PollOptionId] = vote.dataValues.answer;
				voters.set(user.id, voter);
			}

			const attributes = poll.dataValues;
			const owner = attributes.owner?.dataValues;
			return {
				id: attributes.id,
				title: attributes.title,
				description: attributes.description,
				audience: attributes.audience,
				owner: { id: attributes.ownerId, nickname: owner?.nickname ?? '' },
				deadline: attributes.deadline,
				closedAt: attributes.closedAt,
				closed: isPollClosed(attributes, now),
				options: options.map((option) => ({ id: option.dataValues.id, day: option.dataValues.day })),
				voters: [...voters.values()].sort((a, b) => a.nickname.localeCompare(b.nickname))
			};
		} catch (error) {
			console.error('Fehler beim Laden der Abstimmung:', error);
			throw error;
		}
	}

	/** Die eigenen Abstimmungen, neueste zuerst. */
	static async getPollsByOwner(ownerId: string, now: number = Date.now()): Promise<PollListEntry[]> {
		try {
			const polls = await Poll.findAll({ where: { ownerId }, order: [['createdAt', 'DESC']] });
			return polls.map((poll) => ({
				id: poll.dataValues.id,
				title: poll.dataValues.title,
				closed: isPollClosed(poll.dataValues, now),
				createdAt: poll.dataValues.createdAt
			}));
		} catch (error) {
			console.error('Fehler beim Laden der Abstimmungen:', error);
			throw error;
		}
	}

	/**
	 * Speichert die Antworten eines Nutzers. Nur die übergebenen Tage werden gesetzt oder
	 * geändert, die übrigen bleiben, wie sie sind.
	 *
	 * Ob geschlossen, prüft der Server hier bei jeder Stimme – das ersetzt einen Zeitplaner
	 * für die Deadline (entschieden 2026-09-19).
	 */
	static async vote(
		userId: string,
		pollId: string,
		answers: Record<string, Answer>,
		now: number = Date.now()
	): Promise<PollVoteResult> {
		try {
			const poll = await Poll.findByPk(pollId);
			if (!poll) {
				return 'Not found';
			}
			if (isPollClosed(poll.dataValues, now)) {
				return 'Closed';
			}
			const optionIds = Object.keys(answers);
			if (optionIds.length === 0) {
				return 'Invalid';
			}
			const known = await PollOption.count({ where: { PollId: pollId, id: { [Op.in]: optionIds } } });
			if (known !== optionIds.length) {
				// Ein Tag aus einer anderen Abstimmung oder einer, den es nicht gibt.
				return 'Invalid';
			}

			await sequelize.transaction(async (transaction) => {
				for (const optionId of optionIds) {
					await this.setAnswer(userId, optionId, answers[optionId], transaction);
				}
			});
			return 'Success';
		} catch (error) {
			console.error('Fehler beim Abstimmen:', error);
			throw error;
		}
	}

	private static async setAnswer(
		userId: string,
		optionId: string,
		answer: Answer,
		transaction: Transaction
	): Promise<void> {
		const where = { PollOptionId: optionId, UserId: userId };
		const existing = await PollVote.findOne({ where, transaction });
		if (existing) {
			await existing.update({ answer }, { transaction });
			return;
		}
		try {
			await PollVote.create({ id: crypto.randomUUID(), ...where, answer }, { transaction });
		} catch (error) {
			// Zwei gleichzeitige Absendungen desselben Nutzers: Der Unique-Index lässt nur eine
			// Zeile zu, die zweite überschreibt dann deren Antwort.
			if (!(error instanceof UniqueConstraintError)) {
				throw error;
			}
			await PollVote.update({ answer }, { where, transaction });
		}
	}

	static async closePoll(userId: string, pollId: string, now: number = Date.now()): Promise<ChangeResult> {
		return this.updateAsOwner(userId, pollId, { closedAt: new Date(now) });
	}

	/** Öffnet wieder. Ist die Deadline vorbei, bleibt die Abstimmung trotzdem geschlossen. */
	static async reopenPoll(userId: string, pollId: string): Promise<ChangeResult> {
		return this.updateAsOwner(userId, pollId, { closedAt: null });
	}

	/** Löscht die Abstimmung; Tage und Antworten nimmt die FK-Kaskade mit. */
	static async deletePoll(userId: string, pollId: string): Promise<ChangeResult> {
		try {
			const poll = await Poll.findByPk(pollId);
			if (!poll) {
				return 'Data Missing';
			}
			if (!isChangeAllowed(userId, poll.dataValues.ownerId)) {
				return 'Not authorized';
			}
			await poll.destroy();
			return 'Success';
		} catch (error) {
			console.error('Fehler beim Löschen der Abstimmung:', error);
			return 'Failure';
		}
	}

	private static async updateAsOwner(
		userId: string,
		pollId: string,
		values: { closedAt: Date | null }
	): Promise<ChangeResult> {
		try {
			const poll = await Poll.findByPk(pollId);
			if (!poll) {
				return 'Data Missing';
			}
			if (!isChangeAllowed(userId, poll.dataValues.ownerId)) {
				return 'Not authorized';
			}
			await poll.update(values);
			return 'Success';
		} catch (error) {
			console.error('Fehler beim Ändern der Abstimmung:', error);
			return 'Failure';
		}
	}
}
