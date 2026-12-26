import { DataTypes, Model, ModelStatic } from 'sequelize';
import { PollVoteAttributes, PollVoteCreationAttributes } from '$lib/db/attributes/pollVote.attributes';

import { sequelize } from '$lib/db/sequelize';
import { ANSWERS } from '$lib/models/Answer';

export const PollVote: ModelStatic<Model<PollVoteAttributes, PollVoteCreationAttributes>> = sequelize.define(
	'pollVote',
	{
		id: { type: DataTypes.STRING, primaryKey: true, allowNull: false },
		PollOptionId: { type: DataTypes.STRING, allowNull: false },
		UserId: { type: DataTypes.STRING, allowNull: false },
		// In MariaDB zusätzlich per CHECK beschränkt (Migration 0006).
		answer: {
			type: DataTypes.STRING,
			allowNull: false,
			validate: { isIn: [[...ANSWERS]] }
		}
	},
	{
		timestamps: true,
		createdAt: true,
		updatedAt: true,
		// Eine Antwort je Nutzer und Tag.
		indexes: [{ unique: true, fields: ['PollOptionId', 'UserId'] }]
	}
);
