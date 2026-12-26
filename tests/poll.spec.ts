import { test, expect, type Page } from '@playwright/test';
import {
	BASE_PATH,
	clickForResponse,
	login,
	logout,
	openDialog,
	register,
	TEST_PASSWORD,
	uiText,
	uniqueName
} from './test-utils';

/** Kalendertag in n Tagen (`yyyy-mm-dd`). Eine Woche Abstand hält Zeitzonen-Ränder fern. */
function dayIn(days: number): string {
	return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

const DAY_1 = dayIn(7);
const DAY_2 = dayIn(8);

async function vote(page: Page, answers: Record<string, 'yes' | 'maybe' | 'no'>): Promise<void> {
	for (const [day, answer] of Object.entries(answers)) {
		await page.getByTestId(`poll-answer-${day}-${answer}`).check();
	}
	await clickForResponse(page, page.getByTestId('poll-submit'), '?/vote');
	await expect(page.getByTestId('poll-vote-message')).toHaveText(uiText('poll.saved'));
}

test.describe.serial('Terminabstimmung', () => {
	const owner = uniqueName('PollOwner');
	const guest = uniqueName('PollGuest');
	const title = uniqueName('Silvesterplanung');
	let pollPath = '';

	test.beforeAll(async ({ browser }) => {
		const context = await browser.newContext();
		await context.request.post(`${BASE_PATH}/api/test/reset`);
		await context.close();
	});

	test('legt eine Abstimmung mit zwei Tagen an und stimmt selbst ab', async ({ page }) => {
		await register(page, owner);
		await page.getByTestId('nav-polls').click();
		await page.waitForURL(/\/poll$/);
		await expect(page.getByTestId('my-polls-empty')).toBeVisible();

		await page.goto(`${BASE_PATH}/poll/new`, { waitUntil: 'networkidle' });
		await page.getByTestId('poll-title-input').fill(title);
		// Bewusst in umgekehrter Reihenfolge und mit einem leeren dritten Feld.
		await page.getByTestId('poll-day-input-0').fill(DAY_2);
		await page.getByTestId('poll-day-input-1').fill(DAY_1);
		await page.getByTestId('poll-save').click();
		await page.waitForURL(/\/poll\/[0-9a-f-]{36}$/);
		pollPath = new URL(page.url()).pathname;

		await expect(page.getByTestId('poll-title')).toHaveText(title);
		await expect(page.getByTestId('poll-share-url')).toHaveValue(page.url());
		await expect(page.getByTestId('poll-no-votes')).toBeVisible();
		// Aufsteigend sortiert: DAY_1 steht vor DAY_2.
		const headers = page.locator('[data-testid="poll-results"] thead th');
		await expect(headers).toHaveCount(3);

		await vote(page, { [DAY_1]: 'yes', [DAY_2]: 'no' });
		await expect(page.getByTestId(`poll-cell-${owner}-${DAY_1}`)).toHaveText('✓');
		await expect(page.getByTestId(`poll-cell-${owner}-${DAY_2}`)).toHaveText('✗');
		await expect(page.getByTestId(`poll-best-${DAY_1}`)).toBeVisible();

		await page.goto(`${BASE_PATH}/poll`, { waitUntil: 'networkidle' });
		await expect(page.getByTestId('my-polls')).toContainText(title);
		await logout(page);
	});

	test('ein anderer Nutzer stimmt über den Link ab und ändert seine Antwort', async ({ page }) => {
		await register(page, guest);
		await page.goto(pollPath, { waitUntil: 'networkidle' });
		await expect(page.getByTestId('poll-title')).toHaveText(title);
		await expect(page.getByTestId('poll-close')).toHaveCount(0);
		await expect(page.getByTestId('poll-delete')).toHaveCount(0);

		await vote(page, { [DAY_1]: 'maybe', [DAY_2]: 'yes' });
		await expect(page.getByTestId(`poll-total-${DAY_1}`)).toHaveText('✓ 1 · ? 1 · ✗ 0');
		await expect(page.getByTestId(`poll-total-${DAY_2}`)).toHaveText('✓ 1 · ? 0 · ✗ 1');
		await expect(page.getByTestId(`poll-best-${DAY_1}`)).toBeVisible();
		await expect(page.getByTestId(`poll-best-${DAY_2}`)).toHaveCount(0);

		// Die gespeicherte Auswahl bleibt nach dem Neuladen vorbelegt, eine Änderung überschreibt sie.
		await page.reload({ waitUntil: 'networkidle' });
		await expect(page.getByTestId(`poll-answer-${DAY_1}-maybe`)).toBeChecked();
		await vote(page, { [DAY_1]: 'yes' });
		await expect(page.getByTestId(`poll-total-${DAY_1}`)).toHaveText('✓ 2 · ? 0 · ✗ 0');
		await expect(page.getByTestId(`poll-cell-${guest}-${DAY_2}`)).toHaveText('✓');
		await logout(page);
	});

	test('nach dem Schließen nimmt die Abstimmung keine Antworten mehr an', async ({ page }) => {
		await login(page, owner, TEST_PASSWORD);
		await page.goto(pollPath, { waitUntil: 'networkidle' });
		await clickForResponse(page, page.getByTestId('poll-close'), '?/close');
		await expect(page.getByTestId('poll-closed-info')).toBeVisible();
		await expect(page.getByTestId('poll-submit')).toHaveCount(0);
		await expect(page.getByTestId('poll-reopen')).toBeVisible();
		// Das Ergebnis bleibt sichtbar.
		await expect(page.getByTestId(`poll-total-${DAY_1}`)).toHaveText('✓ 2 · ? 0 · ✗ 0');

		// Ein Formular, das noch vor dem Schließen geladen wurde, scheitert mit 409.
		const status = await page.evaluate(async (path) => {
			const body = new FormData();
			body.set('answer-irgendwas', 'yes');
			const response = await fetch(`${path}?/vote`, { method: 'POST', body, headers: { Accept: 'text/html' } });
			return response.status;
		}, pollPath);
		expect(status).toBe(409);
		await logout(page);
	});

	test('ein Fehler des Servers lässt die eingegebenen Tage stehen', async ({ page }) => {
		await login(page, guest, TEST_PASSWORD);
		await page.goto(`${BASE_PATH}/poll/new`, { waitUntil: 'networkidle' });
		// Nur Leerzeichen: `required` lässt das durch, erst der Server lehnt ab.
		await page.getByTestId('poll-title-input').fill('   ');
		await page.getByTestId('poll-day-input-0').fill(DAY_1);
		const response = page.waitForResponse((r) => r.url().includes('/poll/new') && r.request().method() === 'POST');
		await page.getByTestId('poll-save').click();
		await response;
		await expect(page.getByTestId('poll-form-message')).toHaveText(uiText('poll.error.titleRequired'));
		await expect(page.getByTestId('poll-day-input-0')).toHaveValue(DAY_1);
		await expect(page).toHaveURL(/\/poll\/new$/);
	});

	test('der Server lehnt vergangene Tage ab, auch an der Datumsauswahl vorbei', async ({ page }) => {
		// Im Formular verhindert `min` vergangene Tage schon im Browser – hier direkt gepostet.
		await login(page, guest, TEST_PASSWORD);
		const status = await page.evaluate(async (path) => {
			const body = new FormData();
			body.set('title', 'Zu spät');
			body.append('day', '2020-01-01');
			const response = await fetch(path, { method: 'POST', body, headers: { Accept: 'text/html' } });
			return response.status;
		}, `${BASE_PATH}/poll/new`);
		expect(status).toBe(422);
	});

	test('eine unbekannte Abstimmung ergibt 404', async ({ page }) => {
		await login(page, guest, TEST_PASSWORD);
		const response = await page.goto(`${BASE_PATH}/poll/00000000-0000-0000-0000-000000000000`);
		expect(response?.status()).toBe(404);
	});

	test('der Ersteller löscht die Abstimmung', async ({ page }) => {
		await login(page, owner, TEST_PASSWORD);
		await page.goto(pollPath, { waitUntil: 'networkidle' });
		const dialog = page.getByTestId('poll-delete-dialog');
		await openDialog(page.getByTestId('poll-delete'), dialog);
		await dialog.getByTestId('dialog-yes').click();
		await page.waitForURL(/\/poll$/);
		await expect(page.getByTestId('my-polls-empty')).toBeVisible();
		const response = await page.goto(pollPath);
		expect(response?.status()).toBe(404);
	});
});
