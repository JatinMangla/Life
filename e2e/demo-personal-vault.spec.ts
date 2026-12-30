import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const PASSPHRASE = 'copper lantern quiet meadow';

const openDemo = async (page: Page, view = '') => {
  await page.addInitScript(() =>
    sessionStorage.setItem('demo-welcome:personal-vault', 'seen')
  );
  await page.goto(`/demo/personal-vault${view ? `#/${view}` : ''}`);
  await expect(page.locator('[data-view]')).toBeVisible();
  // Clicks before hydration would be lost.
  await page.waitForLoadState('networkidle');
};

/** Below tablet width the navigation is a drawer behind the Menu button. */
const openMenu = async (page: Page) => {
  const menu = page.getByRole('button', { name: /^Menu, current screen/ });
  if (await menu.isVisible()) await menu.click();
};

const nav = (page: Page, name: RegExp) =>
  page.getByRole('navigation', { name: 'Personal Vault', includeHidden: true }).getByRole('link', { name, includeHidden: true });

const visit = async (page: Page, name: RegExp) => {
  await openMenu(page);
  await nav(page, name).click();
};

/** The button exists only while unlocked; on a phone it sits in the closed drawer. */
const expectUnlocked = (page: Page) =>
  expect(page.getByRole('button', { name: 'Lock now', includeHidden: true })).toBeAttached();

const unlock = async (page: Page) => {
  await page.getByRole('button', { name: 'Unlock', exact: true }).click();
  await expectUnlocked(page);
};

test('opens every screen from the navigation', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await openDemo(page);

  for (const [link, heading] of [
    [/^Documents/, 'Documents'],
    [/What the server sees/, 'What the server sees'],
    [/Photos/, 'Photos'],
    [/Backups/, 'Backups'],
    [/Status/, 'Status'],
    [/Security/, 'Security'],
    [/Overview/, 'Overview'],
  ] as const) {
    await visit(page, link);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
  }

  expect(errors).toEqual([]);
});

test('unlocks, encrypts a note and a file, opens, downloads and deletes', async ({
  page,
}) => {
  await openDemo(page, 'documents');

  await page.getByLabel('Passphrase', { exact: true }).fill('wrong passphrase here');
  await page.getByRole('button', { name: 'Unlock', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Incorrect passphrase');

  await page.getByLabel('Passphrase', { exact: true }).fill(PASSPHRASE);
  await unlock(page);
  await expect(page.getByText('Home insurance policy.txt')).toBeVisible();

  await page.getByRole('button', { name: 'Write a note' }).click();
  await page.getByLabel('File name', { exact: true }).fill('Secret recipe.txt');
  await page.getByLabel('Note', { exact: true }).fill('two eggs and a lemon');
  await page.getByRole('button', { name: 'Encrypt and store' }).click();
  await expect(page.getByText('What was just stored')).toBeVisible();
  await expect(nav(page, /^Documents/)).toContainText('7');

  await page.getByRole('button', { name: 'Open Secret recipe.txt' }).click();
  await expect(page.getByRole('dialog')).toContainText('two eggs and a lemon');
  await page.getByRole('button', { name: 'Close', exact: true }).click();

  await page.getByRole('button', { name: 'Choose a file' }).click();
  await page.locator('input[type="file"]').setInputFiles({
    name: 'upload.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from('from the visitor'),
  });
  await expect(page.getByRole('button', { name: 'Open upload.txt' })).toBeVisible();

  await page.locator('input[type="file"]').setInputFiles({
    name: 'huge.bin',
    mimeType: 'application/octet-stream',
    buffer: Buffer.alloc(5 * 1024 * 1024 + 1),
  });
  await expect(page.getByRole('alert')).toContainText('stops at 5 MB');

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download upload.txt' }).click();
  expect((await download).suggestedFilename()).toBe('upload.txt');

  await page.getByRole('button', { name: 'Delete Secret recipe.txt' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete' }).click();
  await expect(page.getByRole('button', { name: 'Open Secret recipe.txt' })).toHaveCount(
    0
  );

  await page.getByLabel(/Search file names/).fill('ferry');
  await expect(page.getByRole('button', { name: /^Open / })).toHaveCount(1);
});

test('shows ciphertext, rejects tampering, changes and recovers the passphrase', async ({
  page,
}) => {
  await openDemo(page, 'server');
  await unlock(page);
  await expect(page.getByTestId('ciphertext')).toHaveText(/^[0-9a-f]+$/);
  await page.getByRole('button', { name: 'Flip one bit and decrypt' }).click();
  await expect(page.getByText(/authentication tag did not match/)).toBeVisible();

  await visit(page, /Security/);
  await page.getByRole('button', { name: 'Change passphrase' }).click();
  await expect(page.getByText('Wrapped key after')).toBeVisible();

  await page.getByRole('button', { name: 'Lock the vault' }).click();
  await visit(page, /^Documents/);
  await page.getByLabel('Passphrase', { exact: true }).fill(PASSPHRASE);
  await page.getByRole('button', { name: 'Unlock', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Incorrect passphrase');

  await page.getByRole('button', { name: 'Forgot passphrase?' }).click();
  await page.getByRole('button', { name: 'Recover and set passphrase' }).click();
  await expectUnlocked(page);
});

test('photos, backups and status react, and Reset restores them', async ({ page }) => {
  await openDemo(page, 'photos');
  const favourites = page.getByRole('button', { name: /^Favourites/ });
  await expect(favourites).toContainText('2');
  await page.getByRole('button', { name: 'Harbour lights' }).click();
  await page.getByRole('button', { name: 'Favourite', exact: true }).click();
  await page.getByRole('button', { name: 'Next photo' }).click();
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(favourites).toContainText('3');

  await visit(page, /Backups/);
  await expect(page.getByText('Not yet checked')).toBeVisible();
  await page.getByRole('button', { name: 'Simulate integrity check' }).click();
  await expect(page.getByTestId('run-result')).toContainText('no errors');
  await expect(page.getByText('Not yet checked')).toHaveCount(0);
  await page.getByRole('button', { name: 'Simulate restore drill' }).click();
  await expect(page.getByTestId('run-result')).toContainText('database only');

  await visit(page, /Status/);
  await page.getByRole('button', { name: 'Stopped, 40 min' }).click();
  await expect(page.getByRole('alert')).toContainText('Metrics are stale');
  await visit(page, /Overview/);
  await expect(page.getByText('Critical').first()).toBeVisible();

  await page.getByRole('button', { name: 'Reset demo' }).click();
  await expect(page.getByText('Critical')).toHaveCount(0);
  await visit(page, /Photos/);
  await expect(favourites).toContainText('2');
  await visit(page, /Backups/);
  await expect(page.getByText('Not yet checked')).toBeVisible();
});

test('walks the whole tour', async ({ page }) => {
  await openDemo(page);
  await page.getByRole('button', { name: 'Take the tour' }).first().click();
  const tour = page.getByRole('dialog');

  for (let step = 1; step < 8; step++) {
    await expect(tour).toContainText(`${step} of 8`);
    await tour.getByRole('button', { name: 'Next' }).click();
  }
  await expect(tour).toContainText('8 of 8');
  await tour.getByRole('button', { name: 'Finish' }).click();
  await expect(tour).toHaveCount(0);
});
