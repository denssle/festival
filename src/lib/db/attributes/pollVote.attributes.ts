import type { Model, Optional } from 'sequelize';
import type { Answer } from '$lib/models/Answer';
import type { UserAttributes, UserCreationAttributes } from '$lib/db/attributes/user.attributes';

/** Die Antwort eines Nutzers zu einem Tag: Ja / Vielleicht / Nein (Typ `Answer`). */
export interface PollVoteAttributes {
	id: string;
	PollOptionId: string;
	UserId: string;
	answer: Answer;
	// Optional eager-geladener Nutzer (via include: { model: User, as: 'User' }).
	User?: Model<UserAttributes, UserCreationAttributes>;
	createdAt: Date;
	updatedAt: Date;
}

export type PollVoteCreationAttributes = Optional<PollVoteAttributes, 'createdAt' | 'updatedAt' | 'User'>;
