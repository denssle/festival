import { type Answer, isAnswer } from '$lib/models/Answer';
import { APP_TIME_ZONE, getDateFromString, toDateInputValue } from '$lib/utils/date.util';

/**
 * Reine Regeln der Terminabstimmung – ohne Datenbank, deshalb hier gebündelt und in
 * `poll.logic.spec.ts` geprüft.
 */

/** Mehr Tage machen eine Abstimmung unübersichtlich; ein Monat reicht für jede Planung. */
export const MAX_POLL_DAYS = 31;

export type PollDaysError = 'none' | 'invalid' | 'past' | 'tooMany';

export type PollDaysResult = { ok: true; days: string[] } | { ok: false; reason: PollDaysError };

/** `yyyy-mm-dd` und ein echter Kalendertag (kein 31.02.). */
export function isValidDay(value: string): boolean {
	return /^\d{4}-\d{2}-\d{2}$/.test(value) && getDateFromString(value, '') !== null;
}

/** Heutiger Kalendertag in der App-Zeitzone (`yyyy-mm-dd`). */
export function todayInAppTimeZone(now: number = Date.now(), timeZone: string = APP_TIME_ZONE): string {
	return toDateInputValue(new Date(now), timeZone);
}

/**
 * Prüft die Tage aus dem Formular: leere Felder fallen weg, doppelte Tage werden zu einem,
 * das Ergebnis ist aufsteigend sortiert.
 *
 * Abgelehnt werden ungültige Werte, Tage vor `today` (über vergangene Tage abzustimmen
 * ergibt keinen Sinn – meist ein Tippfehler im Jahr) und mehr als {@link MAX_POLL_DAYS}.
 * Der Vergleich als Zeichenkette ist bei `yyyy-mm-dd` zugleich der zeitliche.
 */
export function parsePollDays(values: readonly string[], today: string): PollDaysResult {
	const filled = values.map((value) => value.trim()).filter((value) => value !== '');
	if (filled.length === 0) {
		return { ok: false, reason: 'none' };
	}
	if (!filled.every(isValidDay)) {
		return { ok: false, reason: 'invalid' };
	}
	if (filled.some((day) => day < today)) {
		return { ok: false, reason: 'past' };
	}
	const days = [...new Set(filled)].sort();
	if (days.length > MAX_POLL_DAYS) {
		return { ok: false, reason: 'tooMany' };
	}
	return { ok: true, days };
}

export type DeadlineResult = { ok: true; deadline: Date | null } | { ok: false; reason: 'invalid' | 'past' };

/**
 * Optionale Deadline aus einem Datums- und Uhrzeitfeld, als Wanduhrzeit in der App-Zeitzone.
 *
 * Ohne Uhrzeit gilt 23:59 – „bis Freitag“ meint den ganzen Freitag. (Anders als beim
 * Festbeginn, wo `getDateFromString` 12:00 annimmt.) Ein leeres Datum heißt: keine Deadline.
 */
export function parseDeadline(
	date: string,
	time: string,
	now: number = Date.now(),
	timeZone: string = APP_TIME_ZONE
): DeadlineResult {
	if (!date.trim()) {
		return { ok: true, deadline: null };
	}
	const instant = getDateFromString(date.trim(), time.trim() || '23:59', timeZone);
	if (instant === null) {
		return { ok: false, reason: 'invalid' };
	}
	if (instant <= now) {
		return { ok: false, reason: 'past' };
	}
	return { ok: true, deadline: new Date(instant) };
}

interface ClosableTimes {
	closedAt: Date | string | null;
	deadline: Date | string | null;
}

/**
 * Geschlossen ist eine Abstimmung, sobald der Ersteller sie geschlossen hat ODER die
 * Deadline vorbei ist (entschieden 2026-09-19). Kein Zeitplaner nötig: Der Server prüft das
 * bei jeder Stimme und jeder Anzeige.
 */
export function isPollClosed(poll: ClosableTimes, now: number = Date.now()): boolean {
	if (poll.closedAt) {
		return true;
	}
	if (poll.deadline) {
		return new Date(poll.deadline).getTime() <= now;
	}
	return false;
}

export type Tally = Record<Answer, number>;

/** Zählt die Antworten je Tag. Tage ohne Antwort stehen mit lauter Nullen drin. */
export function tallyVotes(
	optionIds: readonly string[],
	votes: readonly { PollOptionId: string; answer: Answer }[]
): Record<string, Tally> {
	const tallies: Record<string, Tally> = {};
	for (const id of optionIds) {
		tallies[id] = { yes: 0, maybe: 0, no: 0 };
	}
	for (const vote of votes) {
		const tally = tallies[vote.PollOptionId];
		if (tally) {
			tally[vote.answer] += 1;
		}
	}
	return tallies;
}

/**
 * Die Tage, die am besten passen: die meisten Ja, bei Gleichstand die meisten Vielleicht.
 * Mehrere bei echtem Gleichstand, keiner, solange niemand Ja oder Vielleicht gesagt hat.
 *
 * Nur eine Hervorhebung – übernommen wird nichts (entschieden 2026-09-19).
 */
export function bestOptionIds(tallies: Record<string, Tally>): string[] {
	const entries = Object.entries(tallies);
	const score = ([, t]: [string, Tally]): [number, number] => [t.yes, t.maybe];
	let best: [number, number] = [0, 0];
	for (const entry of entries) {
		const [yes, maybe] = score(entry);
		if (yes > best[0] || (yes === best[0] && maybe > best[1])) {
			best = [yes, maybe];
		}
	}
	if (best[0] === 0 && best[1] === 0) {
		return [];
	}
	return entries.filter((entry) => score(entry)[0] === best[0] && score(entry)[1] === best[1]).map(([id]) => id);
}

/** Präfix der Formularfelder mit den Antworten: `answer-<optionId>`. */
export const ANSWER_FIELD_PREFIX = 'answer-';

/**
 * Liest die Antworten aus dem Abstimmungsformular. Felder ohne Präfix werden ignoriert,
 * ein Feld mit unbekanntem Wert macht das ganze Formular ungültig (`null`) – lieber
 * ablehnen als stillschweigend einen Teil speichern.
 */
export function parseVoteForm(entries: Iterable<[string, FormDataEntryValue]>): Record<string, Answer> | null {
	const answers: Record<string, Answer> = {};
	for (const [key, value] of entries) {
		if (!key.startsWith(ANSWER_FIELD_PREFIX)) {
			continue;
		}
		const optionId = key.slice(ANSWER_FIELD_PREFIX.length);
		if (!optionId || !isAnswer(value)) {
			return null;
		}
		answers[optionId] = value;
	}
	return answers;
}
