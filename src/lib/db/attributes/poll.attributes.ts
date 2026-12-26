import type { Model, Optional } from 'sequelize';
import type { UserAttributes, UserCreationAttributes } from '$lib/db/attributes/user.attributes';

/**
 * Wer an einer Terminabstimmung teilnehmen darf (entschieden 2026-09-19).
 *
 * Vorerst nur `registered`: jeder angemeldete Nutzer, der den Link hat. Das Feld steht
 * trotzdem von Anfang an in der Tabelle, damit spätere Kreise (nur Freunde, nur eine
 * Gruppe, Teilnahme ohne Anmeldung – siehe TODO.md) eine neue Option werden und keine
 * Umdeutung bestehender Abstimmungen.
 */
export type PollAudience = 'registered';

export const POLL_AUDIENCES: readonly PollAudience[] = ['registered'];

/**
 * Eine Terminabstimmung: Der Ersteller stellt mehrere Tage zur Wahl, Gäste antworten je Tag.
 *
 * Bewusst eigenständig und nicht an ein Festival gebunden – was der Ersteller mit dem
 * Ergebnis macht, ist seine Sache (TODO.md, „Terminabstimmung“).
 */
export interface PollAttributes {
	id: string;
	title: string;
	description: string | null;
	ownerId: string;
	audience: PollAudience;
	/** Optionales Ende. Danach gilt die Abstimmung als geschlossen, ohne dass etwas laufen muss. */
	deadline: Date | null;
	/** Vom Ersteller geschlossen; `null`, solange offen. */
	closedAt: Date | null;
	// Optional eager-geladener Ersteller (via include: { model: User, as: 'owner' }).
	owner?: Model<UserAttributes, UserCreationAttributes>;
	createdAt: Date;
	updatedAt: Date;
}

/** Attribute beim Anlegen: Zeitstempel, nullable Spalten und Assoziation sind optional. */
export type PollCreationAttributes = Optional<
	PollAttributes,
	'createdAt' | 'updatedAt' | 'description' | 'audience' | 'deadline' | 'closedAt' | 'owner'
>;
