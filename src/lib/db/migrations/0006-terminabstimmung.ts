import { DataTypes, QueryInterface, QueryTypes } from 'sequelize';

/**
 * Terminabstimmung, Stufe 1 (Tage), entschieden 2026-09-19 und 2026-12-26:
 *
 * - `polls`: die Abstimmung selbst, eigenständig (kein Festival-Bezug), mit Teilnehmerkreis
 *   `audience` (vorerst nur 'registered'), optionaler Deadline und `closedAt`.
 * - `pollOptions`: die Tage zur Wahl (DATEONLY), je Abstimmung eindeutig.
 * - `pollVotes`: Ja / Vielleicht / Nein je Nutzer und Tag, eindeutig je (Tag, Nutzer).
 *
 * Alle FKs mit ON DELETE CASCADE: Löschen einer Abstimmung räumt Tage und Antworten ab, die
 * Kontolöschung die eigenen Abstimmungen und die eigenen Antworten anderswo.
 *
 * CHECKs auf `audience` und `answer` nur in MariaDB (SQLite kann sie nicht nachträglich
 * anhängen; dort greifen die Modell-Validatoren). Beide Spalten sind keine FK-Spalten, ein
 * ON UPDATE CASCADE stört sie also nicht (Fehler 1901, siehe 0003).
 *
 * Wiederholbar (DDL ist in MariaDB nicht transaktional): Jeder Schritt prüft, ob er schon
 * erledigt ist.
 */

const POLLS = 'polls';
const OPTIONS = 'pollOptions';
const VOTES = 'pollVotes';

const OPTION_INDEX = 'poll_options_poll_id_day';
const VOTE_INDEX = 'poll_votes_poll_option_id_user_id';

const CHECKS: { table: string; name: string; expression: string }[] = [
	{ table: POLLS, name: 'polls_audience_gueltig', expression: "audience IN ('registered')" },
	{ table: VOTES, name: 'poll_votes_answer_gueltig', expression: "answer IN ('yes', 'maybe', 'no')" }
];

export async function up(queryInterface: QueryInterface): Promise<void> {
	const sequelize = queryInterface.sequelize;
	// Alle drei Tabellen zeigen (mittelbar) auf `users` – also deren Sortierung für alle.
	const collation = await collationOf(queryInterface, 'users');

	if (!(await tableExists(queryInterface, POLLS))) {
		await queryInterface.createTable(
			POLLS,
			{
				id: { type: DataTypes.STRING, primaryKey: true, allowNull: false },
				title: { type: DataTypes.STRING, allowNull: false },
				description: { type: DataTypes.TEXT, allowNull: true },
				ownerId: {
					type: DataTypes.STRING,
					allowNull: false,
					references: { model: 'users', key: 'id' },
					onDelete: 'CASCADE',
					onUpdate: 'CASCADE'
				},
				audience: { type: DataTypes.STRING, allowNull: false, defaultValue: 'registered' },
				deadline: { type: DataTypes.DATE, allowNull: true },
				closedAt: { type: DataTypes.DATE, allowNull: true },
				createdAt: { type: DataTypes.DATE, allowNull: false },
				updatedAt: { type: DataTypes.DATE, allowNull: false }
			},
			collation
		);
	}

	if (!(await tableExists(queryInterface, OPTIONS))) {
		await queryInterface.createTable(
			OPTIONS,
			{
				id: { type: DataTypes.STRING, primaryKey: true, allowNull: false },
				PollId: {
					type: DataTypes.STRING,
					allowNull: false,
					references: { model: POLLS, key: 'id' },
					onDelete: 'CASCADE',
					onUpdate: 'CASCADE'
				},
				day: { type: DataTypes.DATEONLY, allowNull: false },
				createdAt: { type: DataTypes.DATE, allowNull: false },
				updatedAt: { type: DataTypes.DATE, allowNull: false }
			},
			collation
		);
	}
	if (!(await indexExists(queryInterface, OPTIONS, OPTION_INDEX))) {
		await queryInterface.addIndex(OPTIONS, ['PollId', 'day'], { unique: true, name: OPTION_INDEX });
	}

	if (!(await tableExists(queryInterface, VOTES))) {
		await queryInterface.createTable(
			VOTES,
			{
				id: { type: DataTypes.STRING, primaryKey: true, allowNull: false },
				PollOptionId: {
					type: DataTypes.STRING,
					allowNull: false,
					references: { model: OPTIONS, key: 'id' },
					onDelete: 'CASCADE',
					onUpdate: 'CASCADE'
				},
				UserId: {
					type: DataTypes.STRING,
					allowNull: false,
					references: { model: 'users', key: 'id' },
					onDelete: 'CASCADE',
					onUpdate: 'CASCADE'
				},
				answer: { type: DataTypes.STRING, allowNull: false },
				createdAt: { type: DataTypes.DATE, allowNull: false },
				updatedAt: { type: DataTypes.DATE, allowNull: false }
			},
			collation
		);
	}
	if (!(await indexExists(queryInterface, VOTES, VOTE_INDEX))) {
		await queryInterface.addIndex(VOTES, ['PollOptionId', 'UserId'], { unique: true, name: VOTE_INDEX });
	}

	if (sequelize.getDialect() !== 'sqlite') {
		for (const check of CHECKS) {
			if (!(await checkExists(queryInterface, check.name))) {
				await sequelize.query(
					`ALTER TABLE \`${check.table}\` ADD CONSTRAINT \`${check.name}\` CHECK (${check.expression})`
				);
			}
		}
	}
}

export async function down(queryInterface: QueryInterface): Promise<void> {
	// Abhängige Tabellen zuerst; die CHECKs und Indizes verschwinden mit ihnen.
	await queryInterface.dropTable(VOTES);
	await queryInterface.dropTable(OPTIONS);
	await queryInterface.dropTable(POLLS);
}

async function tableExists(queryInterface: QueryInterface, table: string): Promise<boolean> {
	const tables = (await queryInterface.showAllTables()) as unknown[];
	return tables.some(
		(entry) => (typeof entry === 'string' ? entry : (entry as { tableName: string }).tableName) === table
	);
}

/** MariaDB kennt kein ADD UNIQUE INDEX IF NOT EXISTS (siehe Baseline-Stempel, v0.7.28). */
async function indexExists(queryInterface: QueryInterface, table: string, name: string): Promise<boolean> {
	const indexes = (await queryInterface.showIndex(table)) as { name: string }[];
	return indexes.some((index) => index.name === name);
}

async function checkExists(queryInterface: QueryInterface, name: string): Promise<boolean> {
	const [row] = await queryInterface.sequelize.query<{ n: number }>(
		'SELECT COUNT(*) AS n FROM information_schema.CHECK_CONSTRAINTS ' +
			'WHERE CONSTRAINT_SCHEMA = DATABASE() AND CONSTRAINT_NAME = ?',
		{ replacements: [name], type: QueryTypes.SELECT }
	);
	return Number(row.n) > 0;
}

/**
 * Sortierung der Tabelle, auf die der FK zeigt. In MariaDB muss die FK-Spalte exakt dieselbe
 * haben (sonst errno 150). Ausführlich in Migration 0003.
 */
async function collationOf(
	queryInterface: QueryInterface,
	table: string
): Promise<{ charset?: string; collate?: string }> {
	const sequelize = queryInterface.sequelize;
	if (sequelize.getDialect() === 'sqlite') {
		return {};
	}
	const [row] = await sequelize.query<{ collation: string }>(
		'SELECT TABLE_COLLATION AS collation FROM information_schema.TABLES ' +
			'WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?',
		{ replacements: [table], type: QueryTypes.SELECT }
	);
	return { charset: row.collation.split('_')[0], collate: row.collation };
}
