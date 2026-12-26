import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { startDB } from '$lib/db/db';
import { createUser, resetDatabase } from '$lib/db/test-fixtures';
import { Poll } from '$lib/db/model/poll';
import { PollOption } from '$lib/db/model/pollOption';
import { PollVote } from '$lib/db/model/pollVote';
import { PollService } from '$lib/services/poll.service';
import { UserService } from '$lib/services/user.service';

/** Terminabstimmung: anlegen, abstimmen, schließen, löschen – und was die Kaskade mitnimmt. */
describe('PollService', () => {
	const NOW = Date.UTC(2026, 11, 26, 12, 0);
	let owner: string;
	let guest: string;
	let pollId: string;
	let optionIds: string[];

	beforeAll(async () => {
		await startDB();
	});

	beforeEach(async () => {
		await resetDatabase();
		owner = await createUser('ersteller');
		guest = await createUser('gast');
		pollId = await PollService.createPoll(owner, {
			title: 'Silvester',
			description: 'Wann passt es?',
			days: ['2027-01-02', '2027-01-01', '2027-01-03'],
			deadline: null
		});
		const poll = await PollService.getPoll(pollId, NOW);
		optionIds = poll!.options.map((option) => option.id);
	});

	describe('anlegen und laden', () => {
		it('liefert Tage aufsteigend, Ersteller nur mit id und nickname', async () => {
			const poll = await PollService.getPoll(pollId, NOW);
			expect(poll?.options.map((option) => option.day)).toEqual(['2027-01-01', '2027-01-02', '2027-01-03']);
			expect(poll?.owner).toEqual({ id: owner, nickname: 'ersteller' });
			expect(poll?.audience).toBe('registered');
			expect(poll?.closed).toBe(false);
			expect(poll?.voters).toEqual([]);
		});

		it('speichert eine leere Beschreibung als null', async () => {
			const id = await PollService.createPoll(owner, {
				title: 'Ohne',
				description: '',
				days: ['2027-01-01'],
				deadline: null
			});
			expect((await Poll.findByPk(id))?.dataValues.description).toBeNull();
		});

		it('meldet eine unbekannte Abstimmung als null', async () => {
			expect(await PollService.getPoll(crypto.randomUUID(), NOW)).toBeNull();
		});

		it('listet die eigenen Abstimmungen, nicht die fremden', async () => {
			await PollService.createPoll(guest, { title: 'Fremd', description: '', days: ['2027-01-01'], deadline: null });
			const mine = await PollService.getPollsByOwner(owner, NOW);
			expect(mine.map((poll) => poll.title)).toEqual(['Silvester']);
		});
	});

	describe('abstimmen', () => {
		it('speichert Antworten je Tag und zeigt sie allen', async () => {
			expect(await PollService.vote(guest, pollId, { [optionIds[0]]: 'yes', [optionIds[1]]: 'maybe' }, NOW)).toBe(
				'Success'
			);
			const poll = await PollService.getPoll(pollId, NOW);
			expect(poll?.voters).toEqual([
				{ id: guest, nickname: 'gast', answers: { [optionIds[0]]: 'yes', [optionIds[1]]: 'maybe' } }
			]);
		});

		it('eine zweite Stimme ändert die Antwort statt eine weitere anzulegen', async () => {
			await PollService.vote(guest, pollId, { [optionIds[0]]: 'yes' }, NOW);
			await PollService.vote(guest, pollId, { [optionIds[0]]: 'no', [optionIds[2]]: 'yes' }, NOW);
			expect(await PollVote.count()).toBe(2);
			const poll = await PollService.getPoll(pollId, NOW);
			expect(poll?.voters[0].answers).toEqual({ [optionIds[0]]: 'no', [optionIds[2]]: 'yes' });
		});

		it('auch der Ersteller darf abstimmen', async () => {
			expect(await PollService.vote(owner, pollId, { [optionIds[0]]: 'yes' }, NOW)).toBe('Success');
		});

		it('lehnt Tage aus einer anderen Abstimmung und leere Stimmen ab', async () => {
			const otherId = await PollService.createPoll(owner, {
				title: 'Andere',
				description: '',
				days: ['2027-02-01'],
				deadline: null
			});
			const otherOption = (await PollService.getPoll(otherId, NOW))!.options[0].id;
			expect(await PollService.vote(guest, pollId, { [optionIds[0]]: 'yes', [otherOption]: 'yes' }, NOW)).toBe(
				'Invalid'
			);
			expect(await PollService.vote(guest, pollId, {}, NOW)).toBe('Invalid');
			expect(await PollVote.count()).toBe(0);
		});

		it('meldet eine unbekannte Abstimmung', async () => {
			expect(await PollService.vote(guest, crypto.randomUUID(), { [optionIds[0]]: 'yes' }, NOW)).toBe('Not found');
		});
	});

	describe('schließen', () => {
		it('nur der Ersteller schließt; danach nimmt sie keine Stimmen mehr an', async () => {
			expect(await PollService.closePoll(guest, pollId, NOW)).toBe('Not authorized');
			expect(await PollService.closePoll(owner, pollId, NOW)).toBe('Success');
			expect((await PollService.getPoll(pollId, NOW))?.closed).toBe(true);
			expect(await PollService.vote(guest, pollId, { [optionIds[0]]: 'yes' }, NOW)).toBe('Closed');
		});

		it('wieder öffnen nimmt wieder Stimmen an', async () => {
			await PollService.closePoll(owner, pollId, NOW);
			expect(await PollService.reopenPoll(guest, pollId)).toBe('Not authorized');
			expect(await PollService.reopenPoll(owner, pollId)).toBe('Success');
			expect(await PollService.vote(guest, pollId, { [optionIds[0]]: 'yes' }, NOW)).toBe('Success');
		});

		it('nach der Deadline geschlossen, ohne dass jemand etwas tut', async () => {
			const deadline = new Date(NOW + 60_000);
			const id = await PollService.createPoll(owner, {
				title: 'Frist',
				description: '',
				days: ['2027-01-01'],
				deadline
			});
			const option = (await PollService.getPoll(id, NOW))!.options[0].id;
			expect(await PollService.vote(guest, id, { [option]: 'yes' }, NOW)).toBe('Success');
			expect(await PollService.vote(guest, id, { [option]: 'no' }, NOW + 60_000)).toBe('Closed');
			expect((await PollService.getPoll(id, NOW + 60_000))?.closed).toBe(true);
		});

		it('meldet eine unbekannte Abstimmung als fehlende Daten', async () => {
			expect(await PollService.closePoll(owner, crypto.randomUUID(), NOW)).toBe('Data Missing');
		});
	});

	describe('löschen', () => {
		it('nur der Ersteller; Tage und Antworten gehen per Kaskade mit', async () => {
			await PollService.vote(guest, pollId, { [optionIds[0]]: 'yes' }, NOW);
			expect(await PollService.deletePoll(guest, pollId)).toBe('Not authorized');
			expect(await PollService.deletePoll(owner, pollId)).toBe('Success');
			expect(await Poll.count()).toBe(0);
			expect(await PollOption.count()).toBe(0);
			expect(await PollVote.count()).toBe(0);
		});

		it('die Kontolöschung nimmt eigene Abstimmungen und eigene Antworten anderswo mit', async () => {
			const guestPoll = await PollService.createPoll(guest, {
				title: 'Vom Gast',
				description: '',
				days: ['2027-03-01'],
				deadline: null
			});
			const guestOption = (await PollService.getPoll(guestPoll, NOW))!.options[0].id;
			await PollService.vote(guest, pollId, { [optionIds[0]]: 'yes' }, NOW);
			await PollService.vote(owner, guestPoll, { [guestOption]: 'maybe' }, NOW);

			await UserService.deleteAccount(guest);

			expect(await Poll.findByPk(guestPoll)).toBeNull();
			expect(await PollOption.count({ where: { PollId: guestPoll } })).toBe(0);
			expect(await PollVote.count({ where: { UserId: guest } })).toBe(0);
			// Die Abstimmung des anderen bleibt, nur ohne die Antwort des Gelöschten.
			expect((await PollService.getPoll(pollId, NOW))?.voters).toEqual([]);
			expect(await PollVote.count()).toBe(0);
		});
	});
});
