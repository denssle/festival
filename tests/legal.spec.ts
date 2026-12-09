import { expect, test } from '@playwright/test';
import { BASE_PATH } from './test-utils';

/**
 * Impressum und Datenschutzerklärung sind Pflichtseiten: Sie müssen ohne Anmeldung
 * erreichbar und aus dem Footer heraus auffindbar sein. Zusätzlich abgesichert:
 * die Obfuskation der E-Mail-Adresse im Impressum – sie hängt an einem
 * clientseitigen `onMount` und würde bei einem Refactoring lautlos wegfallen.
 */
test.describe('Rechtliche Seiten', () => {
	test('sind ohne Anmeldung erreichbar', async ({ page }) => {
		await page.goto(`${BASE_PATH}/impressum`);
		await expect(page.getByTestId('imprint-heading')).toBeVisible();

		await page.goto(`${BASE_PATH}/datenschutz`);
		await expect(page.getByTestId('privacy-heading')).toBeVisible();
	});

	test('sind aus dem Footer verlinkt', async ({ page }) => {
		await page.goto(`${BASE_PATH}/login`);

		await page.getByTestId('footer-privacy').click();
		await page.waitForURL(`**${BASE_PATH}/datenschutz`);

		await page.getByTestId('footer-imprint').click();
		await page.waitForURL(`**${BASE_PATH}/impressum`);
	});

	test('Impressum nennt Namen und Kontakt, aber keine Postanschrift', async ({ page }) => {
		await page.goto(`${BASE_PATH}/impressum`);

		const address = page.locator('address');
		await expect(address).toContainText('Dominik Hellweg');
		await expect(address).toContainText('E-Mail');

		// Die Wohnanschrift ist seit v0.7.81 bewusst draußen (privates Testprojekt).
		// Geprüft wird auf eine Postleitzahl statt auf die alte Straße – so steht die
		// Anschrift nicht wieder im Repository, nur um ihr Fehlen zu belegen.
		await expect(page.locator('article')).not.toContainText(/\b\d{5}\b/);
	});

	test('E-Mail steht nicht im ausgelieferten HTML, wird aber im Browser zum mailto-Link', async ({ page }) => {
		const response = await page.goto(`${BASE_PATH}/impressum`);
		const serverHtml = (await response?.text()) ?? '';

		// Serverseitig darf die Adresse nur in umschriebener Form auftauchen.
		expect(serverHtml).not.toContain('dominik.hellweg@protonmail.com');
		expect(serverHtml).toContain('dominik.hellweg (at) protonmail.com');

		// Nach der Hydration steht ein echter, klickbarer mailto-Link da.
		await expect(page.locator('address a[href="mailto:dominik.hellweg@protonmail.com"]')).toHaveText(
			'dominik.hellweg@protonmail.com'
		);
	});
});
