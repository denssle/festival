import type { Optional } from 'sequelize';

/**
 * Ein Tag, der in einer Terminabstimmung zur Wahl steht.
 *
 * `day` ist ein Kalendertag ohne Uhrzeit (`yyyy-mm-dd`, DATEONLY) – keine Zeitzone, kein
 * Verrutschen um Mitternacht. Die geplante zweite Stufe (Uhrzeiten, TODO.md) kommt als
 * weitere, nullable Spalte hinzu.
 */
export interface PollOptionAttributes {
	id: string;
	PollId: string;
	day: string;
	createdAt: Date;
	updatedAt: Date;
}

export type PollOptionCreationAttributes = Optional<PollOptionAttributes, 'createdAt' | 'updatedAt'>;
