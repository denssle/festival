import { DataTypes, Model, ModelStatic } from 'sequelize';
import { POLL_AUDIENCES, PollAttributes, PollCreationAttributes } from '$lib/db/attributes/poll.attributes';

import { sequelize } from '$lib/db/sequelize';

export const Poll: ModelStatic<Model<PollAttributes, PollCreationAttributes>> = sequelize.define(
	'poll',
	{
		id: { type: DataTypes.STRING, primaryKey: true, allowNull: false },
		title: { type: DataTypes.STRING, allowNull: false },
		description: { type: DataTypes.TEXT },
		ownerId: { type: DataTypes.STRING, allowNull: false },
		// In MariaDB zusätzlich per CHECK beschränkt (Migration 0006).
		audience: {
			type: DataTypes.STRING,
			allowNull: false,
			defaultValue: 'registered',
			validate: { isIn: [POLL_AUDIENCES as string[]] }
		},
		deadline: { type: DataTypes.DATE },
		closedAt: { type: DataTypes.DATE }
	},
	{
		timestamps: true,
		createdAt: true,
		updatedAt: true
	}
);
