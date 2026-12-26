import type { Answer } from '$lib/models/Answer';
import type { PollAudience } from '$lib/db/attributes/poll.attributes';

/**
 * Was eine Terminabstimmung an die Seite ausliefert. Von Nutzern gehen nur `id` und
 * `nickname` raus – nie die rohen UserAttributes mit Passwort-Hash und E-Mail.
 */
export interface PollPerson {
	id: string;
	nickname: string;
}

export interface PollOptionView {
	id: string;
	/** `yyyy-mm-dd` */
	day: string;
}

export interface PollVoter extends PollPerson {
	/** Antwort je Tag (`optionId` → Antwort); Tage ohne Antwort fehlen. */
	answers: Record<string, Answer>;
}

export interface PollView {
	id: string;
	title: string;
	description: string | null;
	audience: PollAudience;
	owner: PollPerson;
	deadline: Date | null;
	closedAt: Date | null;
	/** Vom Server zum Zeitpunkt des Ladens berechnet (`isPollClosed`). */
	closed: boolean;
	options: PollOptionView[];
	/** Alle, die mindestens einen Tag beantwortet haben, nach Nickname sortiert. */
	voters: PollVoter[];
}

/** Eintrag in der Liste „Meine Abstimmungen“. */
export interface PollListEntry {
	id: string;
	title: string;
	closed: boolean;
	createdAt: Date;
}
