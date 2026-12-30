import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';

const url = '/demo/kundli-predict';

async function open(page: Page, view = 'profiles') {
  await page.addInitScript(() =>
    sessionStorage.setItem('demo-welcome:kundli-predict', 'seen')
  );
  await page.goto(`${url}#/${view}`);
  await expect(page.locator(`[data-view="${view}"]`)).toBeVisible();
}

/** The sidebar is a drawer on phones. */
async function visit(page: Page, name: string) {
  const menu = page.getByRole('button', { name: /^Menu, current screen/ });
  if (await menu.isVisible()) await menu.click();
  await page
    .getByRole('navigation', { name: 'Kundli Predict' })
    .getByRole('link', { name: new RegExp(`^${name}\\s*\\d*$`) })
    .click();
}

const title = (page: Page) => page.getByRole('heading', { level: 1 });

test('opens every screen from the navigation', async ({ page }) => {
  await open(page);

  for (const name of [
    'Kundli',
    'Dasha timeline',
    'Transits',
    'Calendar',
    'Matching',
    'Ask',
    'Settings',
    'Profiles',
  ]) {
    await visit(page, name);
    await expect(title(page)).toHaveText(name);
  }
});

test('a new profile is added with a clearly marked sample chart', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'New profile' }).click();
  await page.getByLabel('Full name').fill('Tara Nair');
  await page.getByRole('button', { name: 'Save profile' }).click();

  await expect(page.getByRole('heading', { name: 'Tara Nair' })).toBeVisible();
  await expect(page.getByText('4 saved in this browser tab')).toBeVisible();

  await visit(page, 'Kundli');
  await expect(page.getByRole('note')).toContainText('does not compute new charts');
});

test('houses, planets and chart styles work on the kundli', async ({ page }) => {
  await open(page, 'kundli');

  await page.getByRole('button', { name: /house 10:/ }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: /^House 10:/ })).toBeVisible();

  await page.getByRole('button', { name: 'Explain Saturn' }).click();
  await expect(page.getByRole('heading', { name: /^Saturn in Capricorn/ })).toBeVisible();

  await page.getByRole('button', { name: 'South Indian' }).click();
  await expect(page.getByRole('button', { name: /^Aquarius Asc, house 1/ })).toBeVisible();

  await page.getByRole('button', { name: 'D9' }).click();
  await page.getByRole('button', { name: /^Yogas and doshas/ }).click();
  await expect(page.getByText('Formed by:').first()).toBeVisible();
});

test('dasha, transits and calendar respond', async ({ page }) => {
  await open(page, 'dasha');
  await expect(page.getByText('Current', { exact: true }).first()).toBeVisible();
  await page.getByRole('button', { name: /^Saturn/ }).click();
  await expect(page.getByRole('button', { name: /^Saturn – Saturn/ })).toBeVisible();

  await visit(page, 'Transits');
  await page.getByLabel('Date').fill('2028-06-01');
  await expect(page.getByText('read against')).toContainText('1 Jun 2028');

  await visit(page, 'Calendar');
  await page.getByRole('button', { name: 'Next month' }).click();
  await page.getByRole('button', { name: /^15 \w+ \d{4}/ }).click();
  await expect(page.locator('[data-tour="day"]')).toContainText('15 ');
});

test('matching scores the chosen pair and gives a reading', async ({ page }) => {
  await open(page, 'match');
  await expect(page.locator('[data-tour="score"]')).toContainText('18 of 36');

  await page.getByLabel('Groom').selectOption({ label: 'Kabir Sen' });
  await expect(page.locator('[data-tour="score"]')).toContainText('34.5 of 36');

  await page.getByRole('button', { name: 'Get a reading' }).click();
  await expect(page.getByText('Simulated AI reply')).toBeVisible();
  await expect(page.getByText('Kabir Sen and Ishita Rao score 34.5')).toBeVisible();
});

test('a question is answered from the chart and follow-ups remember it', async ({
  page,
}) => {
  await open(page, 'ask');
  await page.getByRole('button', { name: /job change or promotion/ }).click();
  await expect(page.getByText(/^House 10 \(career/)).toBeVisible();

  await page.getByLabel(/^Ask about/).fill('And after that?');
  await page.getByRole('button', { name: 'Ask', exact: true }).click();
  await expect(page.getByText('follow-up to your last question, on career')).toBeVisible();
});

test('language applies across screens and reset restores everything', async ({
  page,
}) => {
  await open(page, 'settings');
  await page.getByRole('button', { name: 'हिन्दी' }).click();
  await expect(title(page)).toHaveText('सेटिंग्स');
  await visit(page, 'कुंडली');
  await expect(page.getByText('कुंभ').first()).toBeVisible();

  await page.getByRole('button', { name: 'Reset demo' }).click();
  await expect(title(page)).toHaveText('Profiles');
});

test('the tour runs from the first step to Finish', async ({ page }) => {
  await open(page);
  await page.getByRole('button', { name: 'Take the tour' }).first().click();

  const tour = page.getByRole('dialog');
  for (let step = 1; step < 8; step++) {
    await expect(tour).toContainText(`${step} of 8`);
    await tour.getByRole('button', { name: 'Next' }).click();
  }
  await tour.getByRole('button', { name: 'Finish' }).click();
  await expect(tour).toBeHidden();
  await expect(title(page)).toHaveText('Ask');
});
