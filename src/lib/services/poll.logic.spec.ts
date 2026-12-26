import { describe, expect, it } from 'vitest';
import {
	bestOptionIds,
	isPollClosed,
	isValidDay,
	MAX_POLL_DAYS,
	parseDeadline,
	parsePollDays,
	parseVoteForm,
	tallyVotes,
	todayInAppTimeZone
} from '$lib/services/poll.logic';

const TODAY = '2026-12-26';

describe('isValidDay', () => {
	it('nimmt echte Kalendertage', () => {
		expect(isValidDay('2027-02-28')).toBe(true);
		expect(isValidDay('2028-02-29')).toBe(true);
	});

	it('lehnt unmögliche Tage und andere Formate ab', () => {
		expect(isValidDay('2027-02-29')).toBe(false);
		expect(isValidDay('2027-13-01')).toBe(false);
		expect(isValidDay('27.12.2026')).toBe(false);
		expect(isValidDay('2026-12-27T10:00')).toBe(false);
	});
});

describe('todayInAppTimeZone', () => {
	it('rechnet in Berliner Zeit, nicht in UTC', () => {
		// 23:30 UTC am 31.12. ist in Berlin schon der 01.01.
		expect(todayInAppTimeZone(Date.UTC(2026, 11, 31, 23, 30))).toBe('2027-01-01');
	});
});

describe('parsePollDays', () => {
	it('sortiert, entfernt Doppelte und leere Felder', () => {
		expect(parsePollDays(['2027-01-03', '', '2027-01-01', '2027-01-03', '  '], TODAY)).toEqual({
			ok: true,
			days: ['2027-01-01', '2027-01-03']
		});
	});

	it('erlaubt heute', () => {
		expect(parsePollDays([TODAY], TODAY)).toEqual({ ok: true, days: [TODAY] });
	});

	it('verlangt mindestens einen Tag', () => {
		expect(parsePollDays(['', ' '], TODAY)).toEqual({ ok: false, reason: 'none' });
	});

	it('lehnt ungültige Tage ab', () => {
		expect(parsePollDays(['2027-02-30'], TODAY)).toEqual({ ok: false, reason: 'invalid' });
	});

	it('lehnt vergangene Tage ab', () => {
		expect(parsePollDays(['2027-01-01', '2026-12-25'], TODAY)).toEqual({ ok: false, reason: 'past' });
	});

	it('begrenzt die Zahl der Tage, gezählt nach dem Entfernen der Doppelten', () => {
		const days = Array.from({ length: MAX_POLL_DAYS + 1 }, (_, i) => `2027-01-${String(i + 1).padStart(2, '0')}`);
		expect(parsePollDays(days.slice(0, MAX_POLL_DAYS), TODAY).ok).toBe(true);
		expect(parsePollDays([...days.slice(0, MAX_POLL_DAYS), '2027-01-01'], TODAY).ok).toBe(true);
		const tooMany = [...days.slice(0, MAX_POLL_DAYS), '2027-02-01'];
		expect(parsePollDays(tooMany, TODAY)).toEqual({ ok: false, reason: 'tooMany' });
	});
});

describe('parseDeadline', () => {
	const now = Date.UTC(2026, 11, 26, 12, 0);

	it('ohne Datum gibt es keine Deadline', () => {
		expect(parseDeadline('', '18:00', now)).toEqual({ ok: true, deadline: null });
	});

	it('ohne Uhrzeit gilt 23:59 Berliner Zeit', () => {
		const result = parseDeadline('2027-01-08', '', now);
		expect(result).toEqual({ ok: true, deadline: new Date(Date.UTC(2027, 0, 8, 22, 59)) });
	});

	it('nimmt die Uhrzeit als Berliner Zeit (Sommerzeit)', () => {
		const result = parseDeadline('2027-07-01', '18:00', now);
		expect(result).toEqual({ ok: true, deadline: new Date(Date.UTC(2027, 6, 1, 16, 0)) });
	});

	it('lehnt Vergangenes und Ungültiges ab', () => {
		expect(parseDeadline('2026-12-26', '12:00', now)).toEqual({ ok: false, reason: 'past' });
		expect(parseDeadline('2027-02-30', '', now)).toEqual({ ok: false, reason: 'invalid' });
		expect(parseDeadline('2027-01-08', '25:00', now)).toEqual({ ok: false, reason: 'invalid' });
	});
});

describe('isPollClosed', () => {
	const now = Date.UTC(2026, 11, 26, 12, 0);

	it('offen ohne closedAt und ohne Deadline', () => {
		expect(isPollClosed({ closedAt: null, deadline: null }, now)).toBe(false);
	});

	it('geschlossen, sobald der Ersteller schließt', () => {
		expect(isPollClosed({ closedAt: new Date(now - 1000), deadline: null }, now)).toBe(true);
	});

	it('geschlossen ab der Deadline, auch ohne dass jemand schließt', () => {
		expect(isPollClosed({ closedAt: null, deadline: new Date(now + 1000) }, now)).toBe(false);
		expect(isPollClosed({ closedAt: null, deadline: new Date(now) }, now)).toBe(true);
	});

	it('versteht Zeitpunkte auch als Zeichenkette (JSON)', () => {
		expect(isPollClosed({ closedAt: null, deadline: new Date(now - 1).toISOString() }, now)).toBe(true);
	});
});

describe('tallyVotes und bestOptionIds', () => {
	it('zählt je Tag, Tage ohne Antwort mit Nullen', () => {
		const tallies = tallyVotes(
			['a', 'b', 'c'],
			[
				{ PollOptionId: 'a', answer: 'yes' },
				{ PollOptionId: 'a', answer: 'no' },
				{ PollOptionId: 'b', answer: 'maybe' },
				{ PollOptionId: 'fremd', answer: 'yes' }
			]
		);
		expect(tallies).toEqual({
			a: { yes: 1, maybe: 0, no: 1 },
			b: { yes: 0, maybe: 1, no: 0 },
			c: { yes: 0, maybe: 0, no: 0 }
		});
	});

	it('die meisten Ja gewinnen, Vielleicht entscheidet bei Gleichstand', () => {
		expect(
			bestOptionIds({
				a: { yes: 2, maybe: 0, no: 1 },
				b: { yes: 2, maybe: 1, no: 0 },
				c: { yes: 1, maybe: 3, no: 0 }
			})
		).toEqual(['b']);
	});

	it('bei echtem Gleichstand alle, ohne Ja und Vielleicht keinen', () => {
		expect(
			bestOptionIds({
				a: { yes: 1, maybe: 1, no: 0 },
				b: { yes: 1, maybe: 1, no: 2 }
			})
		).toEqual(['a', 'b']);
		expect(bestOptionIds({ a: { yes: 0, maybe: 0, no: 3 } })).toEqual([]);
		expect(bestOptionIds({})).toEqual([]);
	});

	it('nur Vielleicht reicht für eine Hervorhebung', () => {
		expect(bestOptionIds({ a: { yes: 0, maybe: 1, no: 0 }, b: { yes: 0, maybe: 0, no: 0 } })).toEqual(['a']);
	});
});

describe('parseVoteForm', () => {
	it('liest die Antworten je Tag und ignoriert fremde Felder', () => {
		expect(
			parseVoteForm([
				['answer-a', 'yes'],
				['answer-b', 'maybe'],
				['sonstwas', 'x']
			])
		).toEqual({ a: 'yes', b: 'maybe' });
	});

	it('ein unbekannter Wert macht das Formular ungültig', () => {
		expect(parseVoteForm([['answer-a', 'vielleicht']])).toBeNull();
		expect(parseVoteForm([['answer-', 'yes']])).toBeNull();
	});

	it('leeres Formular ergibt keine Antworten', () => {
		expect(parseVoteForm([])).toEqual({});
	});
});
