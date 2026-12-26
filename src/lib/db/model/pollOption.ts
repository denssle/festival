import { DataTypes, Model, ModelStatic } from 'sequelize';
import { PollOptionAttributes, PollOptionCreationAttributes } from '$lib/db/attributes/pollOption.attributes';

import { sequelize } from '$lib/db/sequelize';

export const PollOption: ModelStatic<Model<PollOptionAttributes, PollOptionCreationAttributes>> = sequelize.define(
	'pollOption',
	{
		id: { type: DataTypes.STRING, primaryKey: true, allowNull: false },
		PollId: { type: DataTypes.STRING, allowNull: false },
		day: { type: DataTypes.DATEONLY, allowNull: false }
	},
	{
		timestamps: true,
		createdAt: true,
		updatedAt: true,
		// Jeder Tag höchstens einmal je Abstimmung.
		indexes: [{ unique: true, fields: ['PollId', 'day'] }]
	}
);
